import { cn } from "../utils/cn";

export default function Card({ children, className, as: Element = "div", ...props }) {
  return (
    <Element className={cn("card transition-[border-color,box-shadow,transform] duration-200", className)} {...props}>
      {children}
    </Element>
  );
}

export function CardHeader({ children, className }) {
  return <div className={cn("border-b border-slate-100 p-5", className)}>{children}</div>;
}

export function CardContent({ children, className }) {
  return <div className={cn("p-5", className)}>{children}</div>;
}
