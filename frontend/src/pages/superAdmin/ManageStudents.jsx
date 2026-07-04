import UserManagementView from "../../components/admin/UserManagementView";

export default function ManageStudents() {
  return <UserManagementView title="Manage Students" description="Create, edit, block, or remove student accounts." roleFilter="student" defaultRole="student" />;
}
