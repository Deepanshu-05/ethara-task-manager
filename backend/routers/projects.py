from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models.user import User
from models.project import Project, ProjectMember
from models.task import Task
from schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse, AddMemberRequest
from core.deps import get_current_user

router = APIRouter(prefix="/api/projects", tags=["projects"])

def check_project_access(project_id: int, user: User, db: Session):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    is_owner = project.owner_id == user.id
    is_member = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user.id
    ).first()
    
    if not is_owner and not is_member and user.role != "admin":
        raise HTTPException(status_code=403, detail="Access denied")
    
    return project

@router.post("/", response_model=ProjectResponse)
def create_project(data: ProjectCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = Project(name=data.name, description=data.description, owner_id=current_user.id)
    db.add(project)
    db.commit()
    db.refresh(project)
    
    # Auto-add owner as admin member
    member = ProjectMember(project_id=project.id, user_id=current_user.id, role="admin")
    db.add(member)
    db.commit()
    
    project.member_count = 1
    project.task_count = 0
    return project

@router.get("/", response_model=List[ProjectResponse])
def get_projects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role == "admin":
        projects = db.query(Project).all()
    else:
        owned = db.query(Project).filter(Project.owner_id == current_user.id).all()
        member_project_ids = db.query(ProjectMember.project_id).filter(ProjectMember.user_id == current_user.id).all()
        member_ids = [p[0] for p in member_project_ids]
        member_projects = db.query(Project).filter(Project.id.in_(member_ids)).all()
        
        seen = {p.id for p in owned}
        projects = owned + [p for p in member_projects if p.id not in seen]
    
    result = []
    for p in projects:
        p.member_count = len(p.members)
        p.task_count = len(p.tasks)
        result.append(p)
    return result

@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = check_project_access(project_id, current_user, db)
    project.member_count = len(project.members)
    project.task_count = len(project.tasks)
    return project

@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(project_id: int, data: ProjectUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = check_project_access(project_id, current_user, db)
    if project.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only owner can update project")
    
    for key, value in data.model_dump(exclude_none=True).items():
        setattr(project, key, value)
    db.commit()
    db.refresh(project)
    project.member_count = len(project.members)
    project.task_count = len(project.tasks)
    return project

@router.delete("/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = check_project_access(project_id, current_user, db)
    if project.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only owner can delete project")
    db.delete(project)
    db.commit()
    return {"message": "Project deleted"}

@router.post("/{project_id}/members")
def add_member(project_id: int, data: AddMemberRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = check_project_access(project_id, current_user, db)
    if project.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only owner can add members")
    
    existing = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == data.user_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="User already a member")
    
    user = db.query(User).filter(User.id == data.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    member = ProjectMember(project_id=project_id, user_id=data.user_id, role=data.role)
    db.add(member)
    db.commit()
    return {"message": "Member added"}

@router.delete("/{project_id}/members/{user_id}")
def remove_member(project_id: int, user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = check_project_access(project_id, current_user, db)
    if project.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only owner can remove members")
    
    member = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user_id
    ).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    
    db.delete(member)
    db.commit()
    return {"message": "Member removed"}

@router.get("/{project_id}/members")
def get_members(project_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    check_project_access(project_id, current_user, db)
    members = db.query(ProjectMember).filter(ProjectMember.project_id == project_id).all()
    result = []
    for m in members:
        result.append({
            "id": m.user.id,
            "name": m.user.name,
            "email": m.user.email,
            "role": m.role,
            "joined_at": m.joined_at
        })
    return result
