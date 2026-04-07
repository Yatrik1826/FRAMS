const SettingsPage = () => {
  return (
    <div className="card space-y-3 p-4">
      <h2 className="text-xl font-bold">Settings</h2>
      <p className="text-sm" style={{ color: "var(--muted)" }}>
        Configure attendance start time, recognition thresholds, and API connectivity via backend `.env`.
      </p>
      <ul className="list-disc pl-5 text-sm">
        <li>Office start time controls late marking.</li>
        <li>Recognition threshold controls unknown-face detection strictness.</li>
        <li>CORS/API URL can be configured for production domains.</li>
      </ul>
    </div>
  );
};

export default SettingsPage;
