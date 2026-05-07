from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from database import get_db
from models.user import User
from models.project import Project, ProjectMember
from models.task import Task
from schemas.task import TaskCreate, TaskUpdate, TaskResponse
from core.deps import get_current_user
from ai.priority_engine import analyze_priority, get_priority_explanation

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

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

@router.post("/project/{project_id}", response_model=TaskResponse)
def create_task(project_id: int, data: TaskCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    check_project_access(project_id, current_user, db)
    
    # AI: auto-suggest priority
    ai_priority = analyze_priority(data.title, data.description or "")
    
    task = Task(
        title=data.title,
        description=data.description,
        status=data.status,
        priority=data.priority,
        ai_suggested_priority=ai_priority,
        project_id=project_id,
        assignee_id=data.assignee_id,
        creator_id=current_user.id,
        due_date=data.due_date
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    
    task.assignee_name = task.assignee.name if task.assignee else None
    return task

@router.get("/project/{project_id}", response_model=List[TaskResponse])
def get_project_tasks(project_id: int, status: Optional[str] = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    check_project_access(project_id, current_user, db)
    
    query = db.query(Task).filter(Task.project_id == project_id)
    if status:
        query = query.filter(Task.status == status)
    tasks = query.all()
    
    for task in tasks:
        task.assignee_name = task.assignee.name if task.assignee else None
    return tasks

@router.get("/my-tasks", response_model=List[TaskResponse])
def get_my_tasks(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    tasks = db.query(Task).filter(Task.assignee_id == current_user.id).all()
    for task in tasks:
        task.assignee_name = task.assignee.name if task.assignee else None
    return tasks

@router.get("/dashboard/stats")
def get_dashboard_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role == "admin":
        total_tasks = db.query(Task).count()
        todo = db.query(Task).filter(Task.status == "todo").count()
        in_progress = db.query(Task).filter(Task.status == "in_progress").count()
        done = db.query(Task).filter(Task.status == "done").count()
        overdue = db.query(Task).filter(Task.due_date < datetime.utcnow(), Task.status != "done").count()
    else:
        # Get accessible project IDs
        owned = db.query(Project).filter(Project.owner_id == current_user.id).all()
        member_ids_q = db.query(ProjectMember.project_id).filter(ProjectMember.user_id == current_user.id).all()
        project_ids = list({p.id for p in owned} | {m[0] for m in member_ids_q})
        
        total_tasks = db.query(Task).filter(Task.project_id.in_(project_ids)).count()
        todo = db.query(Task).filter(Task.project_id.in_(project_ids), Task.status == "todo").count()
        in_progress = db.query(Task).filter(Task.project_id.in_(project_ids), Task.status == "in_progress").count()
        done = db.query(Task).filter(Task.project_id.in_(project_ids), Task.status == "done").count()
        overdue = db.query(Task).filter(Task.project_id.in_(project_ids), Task.due_date < datetime.utcnow(), Task.status != "done").count()
    
    return {
        "total_tasks": total_tasks,
        "todo": todo,
        "in_progress": in_progress,
        "done": done,
        "overdue": overdue,
    }

@router.get("/{task_id}", response_model=TaskResponse)
def get_task(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    check_project_access(task.project_id, current_user, db)
    task.assignee_name = task.assignee.name if task.assignee else None
    return task

@router.put("/{task_id}", response_model=TaskResponse)
def update_task(task_id: int, data: TaskUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    check_project_access(task.project_id, current_user, db)
    
    for key, value in data.model_dump(exclude_none=True).items():
        setattr(task, key, value)
    
    # Re-analyze if title/description changed
    if data.title or data.description:
        task.ai_suggested_priority = analyze_priority(task.title, task.description or "")
    
    task.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(task)
    task.assignee_name = task.assignee.name if task.assignee else None
    return task

@router.delete("/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    check_project_access(task.project_id, current_user, db)
    db.delete(task)
    db.commit()
    return {"message": "Task deleted"}

@router.post("/{task_id}/ai-analyze")
def analyze_task_priority(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    result = get_priority_explanation(task.title, task.description or "")
    return result
