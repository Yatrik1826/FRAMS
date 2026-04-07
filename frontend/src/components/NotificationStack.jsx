import { useUIStore } from "../store/uiStore";

const NotificationStack = () => {
  const { notifications, dismissNotification } = useUIStore();

  return (
    <div className="fixed right-6 top-6 z-50 space-y-2">
      {notifications.map((n) => (
        <div key={n.id} className="card min-w-[260px] px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold">{n.title}</p>
              <p className="text-xs opacity-80">{n.message}</p>
            </div>
            <button className="text-xs" onClick={() => dismissNotification(n.id)}>
              Close
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default NotificationStack;
