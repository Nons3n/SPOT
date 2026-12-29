import { ScrollView, StyleSheet } from "react-native";

import { useCategories } from "../hooks/useCatalog";
import { Chip } from "./ui";

type Props = { selected: string[]; onChange: (slugs: string[]) => void };

export function toggle(slugs: string[], slug: string) {
  return slugs.includes(slug) ? slugs.filter((s) => s !== slug) : [...slugs, slug];
}

/** Filtro por categorías. Elegir varias suma sus resultados. */
export function CategoryChips({ selected, onChange }: Props) {
  const { data = [] } = useCategories();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
    >
      {data.map(({ name, slug }) => (
        <Chip
          key={slug}
          label={name}
          selected={selected.includes(slug)}
          onPress={() => onChange(toggle(selected, slug))}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { gap: 8, paddingHorizontal: 16 },
});
