# Nutrition data

The catalog is from [USDA FoodData Central SR Legacy April 2018 CSV](https://fdc.nal.usda.gov/download-datasets/), released into the public domain under CC0 by USDA. The publication date attached to individual FDC rows in the archive can differ from the underlying SR Legacy release date.

Run `npm run data`. The Python importer fetches the archive from USDA, verifies its pinned SHA-256, and joins FDC food IDs to nutrients 1008 (kcal), 1003 (protein), 1005 (carbohydrate by difference), and 1004 (total lipid). Records with missing inputs are excluded. Zero is retained as a numeric value. The output holds 7,793 foods and is approximately 1.42 MB before compression.

`scripts/food-names.tsv` adds 54 curated Spanish names and aliases for common foods. Remaining names use the USDA English descriptions. States are explicitly curated for the bilingual list. For other foods, clear descriptors in the English name supply raw/cooked state, otherwise the state is unspecified. The editor links to each original FDC ID. Alias matches and preparation variants remain editable.

For each nutrient, multiply the amount per 100 g by portion grams and divide by 100. Totals sum full precision values and round only for presentation. The meal record retains its nutrient snapshot. The backup includes the dataset version. Per-recipe variability, cooking and added oil can change results.
