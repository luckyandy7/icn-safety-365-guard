interface SectionNavProps {
  items: Array<{ id: string; label: string }>;
}

export function SectionNav({ items }: SectionNavProps) {
  return (
    <nav className="section-nav">
      <span className="section-nav-caption">Jump</span>
      {items.map((item) => (
        <a key={item.id} className="section-nav-link" href={`#${item.id}`}>
          {item.label}
        </a>
      ))}
    </nav>
  );
}
