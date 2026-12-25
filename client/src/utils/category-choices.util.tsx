import type { Category, Subcategory } from "../types";
import type { TChoice } from "../components/ChoiceList.component";
import CategoryIcon from "../components/CategoryIcon.component";

/** The first subcategories of a category, so its tile is recognised at a glance. */
const preview = (subcategories: Subcategory[], categoryId: string) => {
  const names = subcategories
    .filter((item) => item.category === categoryId)
    .map((item) => item.name);
  return names.length > 2 ? `${names.slice(0, 2).join(", ")}…` : names.join(", ") || undefined;
};

/** Categories as the cards of the new movement (ChoiceList layout="tiles"). */
export const categoryChoices = (
  categories: Category[],
  subcategories: Subcategory[] = [],
): TChoice[] =>
  categories.map((item) => ({
    key: item._id,
    label: item.name,
    description: preview(subcategories, item._id),
    color: item.color,
    icon: <CategoryIcon name={item.name} />,
  }));

/** The subcategories of a category as cards or rows, each with its icon. */
export const subcategoryChoices = (
  subcategories: Subcategory[],
  category: Category | undefined,
): TChoice[] =>
  subcategories
    .filter((item) => item.category === category?._id)
    .map((item) => ({
      key: item._id,
      label: item.name,
      color: category?.color,
      icon: <CategoryIcon name={item.name} parent={category?.name} />,
    }));
