import { Icon } from "./Icon";

export function AdminPlaceholderPage({ icon, title, description }) {
  return (
    <div className="admin-placeholder">
      <div className="admin-placeholder__icon">
        <Icon name={icon} size={26} color="#0034A8" />
      </div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
