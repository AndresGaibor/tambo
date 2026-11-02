export function EditGroupFields({
  name,
  icon,
  errors,
  onName,
  onIcon,
}: {
  name: string;
  icon: string;
  errors: Record<string, string>;
  onName: (value: string) => void;
  onIcon: (value: string) => void;
}) {
  return (
    <>
      <div className="field">
        <label htmlFor="g-name">Nombre</label>
        <input id="g-name" value={name} onChange={(e) => onName(e.target.value)} />
        {errors.name && <span className="field-error">{errors.name}</span>}
      </div>
      <div className="field">
        <label htmlFor="g-icon">Icono (opcional)</label>
        <input
          id="g-icon"
          placeholder="lucide:leaf o un emoji"
          value={icon}
          onChange={(e) => onIcon(e.target.value)}
        />
        {errors.icon && <span className="field-error">{errors.icon}</span>}
      </div>
    </>
  );
}
