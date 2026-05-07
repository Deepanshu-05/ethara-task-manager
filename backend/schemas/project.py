from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from models.project import ProjectStatus

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None

class MemberInfo(BaseModel):
    id: int
    name: str
    email: str
    role: str

    class Config:
        from_attributes = True

class ProjectResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    status: ProjectStatus
    owner_id: int
    created_at: datetime
    member_count: Optional[int] = 0
    task_count: Optional[int] = 0

    class Config:
        from_attributes = True

class AddMemberRequest(BaseModel):
    user_id: int
    role: str = "member"
