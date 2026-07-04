import UserManagementView from "../../components/admin/UserManagementView";

export default function ManageStudents() {
  return (
    <UserManagementView
      eyebrow="Administration"
      title="Manage Students"
      description="Create, edit, block, unblock, or remove student accounts."
      roleFilter="student"
      defaultRole="student"
    />
  );
}
