from fastapi import APIRouter, Depends

from app.auth.dependencies import CurrentUser, require_roles
from app.database.mongo import get_database
from app.services.face_service import face_service
from app.services.student_service import StudentService

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/stats", response_model=dict)
async def stats(_: CurrentUser = Depends(require_roles("principal"))):
    db = get_database()
    return {
        "users": await db["users"].count_documents({}),
        "principals": await db["users"].count_documents({"role": {"$in": ["principal", "admin"]}}),
        "teachers": await db["users"].count_documents({"role": "teacher"}),
        "studentsUsers": await db["users"].count_documents({"role": "student"}),
        "students": await db["students"].count_documents({}),
        "attendance": await db["attendance"].count_documents({}),
        "logs": await db["logs"].count_documents({}),
    }


@router.get("/logs", response_model=list[dict])
async def logs(user: CurrentUser = Depends(require_roles("principal", "teacher"))):
    db = get_database()
    query = {}
    if user.role == "teacher":
        query = {
            "$or": [
                {"actorId": user.user_id},
                {"meta.assignedFacultyId": user.user_id},
                {"meta.branch": user.branch},
                {"subjectType": "attendance"},
            ]
        }
    logs_data = await db["logs"].find(query).sort("timestamp", -1).to_list(length=200)
    for row in logs_data:
        row["_id"] = str(row["_id"])
    return logs_data


@router.get("/diagnostics", response_model=dict)
async def diagnostics(user: CurrentUser = Depends(require_roles("principal", "teacher"))):
    db = get_database()
    student_service = StudentService(db)
    students_with_faces = await student_service.students_with_encodings(faculty_user_id=user.user_id if user.role == "teacher" else None)
    linked_student_accounts = await db["users"].count_documents({"role": "student", "linkedStudentId": {"$exists": True, "$ne": None}})
    unlinked_student_accounts = await db["users"].count_documents({"role": "student", "$or": [{"linkedStudentId": None}, {"linkedStudentId": {"$exists": False}}]})
    branch_breakdown = await db["students"].aggregate(
        [
            {"$group": {"_id": "$department", "count": {"$sum": 1}}},
            {"$sort": {"_id": 1}},
        ]
    ).to_list(length=100)
    return {
        **face_service.diagnose(students_with_faces),
        "linkedStudentAccounts": linked_student_accounts,
        "unlinkedStudentAccounts": unlinked_student_accounts,
        "branchBreakdown": [{"branch": row["_id"], "count": row["count"]} for row in branch_breakdown],
    }
