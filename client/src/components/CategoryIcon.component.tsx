import { createElement } from "react";
import { iconForName } from "../utils/category-icon.util";
import Initial from "./Initial.component";

/**
 * The icon of a category or subcategory, chosen from its name. A subcategory
 * without one takes the icon of its category (`parent`); failing both, the
 * initial of the name.
 */
export default function CategoryIcon({
  name,
  parent,
  size = 17,
  className,
}: {
  name: string;
  parent?: string;
  size?: number;
  className?: string;
}) {
  const icon = iconForName(name, parent);
  return icon ? (
    createElement(icon, { size, className, "aria-hidden": true })
  ) : (
    <Initial name={name} className={className} />
  );
}
