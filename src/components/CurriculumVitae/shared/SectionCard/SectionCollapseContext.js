import { createContext } from "react";

/**
 * Lets a SectionCard fold up without every card having to pass props along.
 * Value: { collapsed, dragging, toggle } or null (the card then has no fold control, like Personal Information).
 *   collapsed  the user folded this section
 *   dragging   a section is being dragged, so every section is folded to its title
 */
export const SectionCollapseContext = createContext(null);
