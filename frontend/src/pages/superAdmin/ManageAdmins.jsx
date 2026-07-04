import UserManagementView from "../../components/admin/UserManagementView";

export default function ManageAdmins() {
  return <UserManagementView title="Manage Administrators" description="Create, edit, block, or remove platform administrators." roleFilter="admin" defaultRole="admin" />;
}
