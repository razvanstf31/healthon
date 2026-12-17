// Se remontează la fiecare navigare: pagina nouă intră lin. Doar opacitate: un transform ar muta stratul „fixed” al hărții.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
