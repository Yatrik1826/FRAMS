import { useAuthStore } from "../store/authStore";

const ProfilePage = () => {
  const { user } = useAuthStore();

  return (
    <div className="card max-w-xl p-4">
      <h2 className="text-xl font-bold">Profile</h2>
      <div className="mt-4 space-y-2 text-sm">
        <p><strong>Name:</strong> {user?.name}</p>
        <p><strong>Email:</strong> {user?.email}</p>
        <p><strong>Role:</strong> {user?.role}</p>
        <p><strong>User ID:</strong> {user?._id || user?.id}</p>
      </div>
    </div>
  );
};

export default ProfilePage;
