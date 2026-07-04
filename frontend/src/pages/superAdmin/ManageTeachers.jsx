import UserManagementView from "../../components/admin/UserManagementView";

export default function ManageTeachers() {
  return <UserManagementView title="Manage Teachers" description="Manage teaching accounts and approve pending teacher registrations." roleFilter="teacher" defaultRole="teacher" />;
}
