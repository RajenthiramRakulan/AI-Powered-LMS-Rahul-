import UserManagementView from "../../components/admin/UserManagementView";

export default function ManageTeachers() {
  return (
    <UserManagementView
      eyebrow="Administration"
      title="Manage Teachers"
      description="Create, edit, activate, block, or remove teacher accounts."
      roleFilter="teacher"
      defaultRole="teacher"
    />
  );
}
