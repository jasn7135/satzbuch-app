import { libraryName, libraryNamesInAllLanguages } from "../i18n/library.js";

function localizedPortion(portion) {
  return portion && Object.freeze({ ...portion, label: libraryName("portions", portion.label, portion.label) });
}

function food(id, germanName, kcal, protein, carbs, fat, portion = null) {
  const name = libraryName("foods", id, germanName);
  const searchNames = libraryNamesInAllLanguages("foods", id, germanName).filter((candidate) => candidate !== name);
  return Object.freeze({ id, name, searchNames: Object.freeze(searchNames), per100: Object.freeze({ kcal, protein, carbs, fat }), portion: localizedPortion(portion) });
}

export const FOODS = Object.freeze([
  food("oats", "Haferflocken", 370, 13.5, 58.7, 7, { label: "1 Portion", grams: 50 }),
  food("muesli", "Früchtemüsli", 360, 9, 64, 6, { label: "1 Portion", grams: 60 }),
  food("cornflakes", "Cornflakes", 378, 7, 84, 0.9, { label: "1 Portion", grams: 30 }),
  food("wholegrain-bread", "Vollkornbrot", 200, 7, 38, 1.5, { label: "1 Scheibe", grams: 50 }),
  food("bread-roll", "Brötchen", 270, 9, 53, 1.5, { label: "1 Brötchen", grams: 60 }),
  food("toast", "Toastbrot", 260, 8, 48, 3.5, { label: "1 Scheibe", grams: 25 }),
  food("tortilla", "Weizen-Wrap", 300, 8, 50, 7.5, { label: "1 Wrap", grams: 60 }),
  food("rice-cakes", "Reiswaffeln", 387, 8, 81, 2.8, { label: "1 Waffel", grams: 8 }),
  food("rice-cooked", "Reis, gekocht", 130, 2.7, 28, 0.3, { label: "1 Portion", grams: 200 }),
  food("pasta-cooked", "Nudeln, gekocht", 158, 5.8, 30.9, 0.9, { label: "1 Portion", grams: 250 }),
  food("potatoes", "Kartoffeln, gekocht", 77, 2, 17, 0.1, { label: "1 Portion", grams: 250 }),
  food("sweet-potato", "Süßkartoffel, gegart", 90, 2, 21, 0.2, { label: "1 Portion", grams: 200 }),
  food("lentils", "Linsen, gegart", 116, 9, 20, 0.4, { label: "1 Portion", grams: 150 }),
  food("chickpeas", "Kichererbsen, gegart", 164, 8.9, 20, 2.6, { label: "1 Portion", grams: 150 }),

  food("chicken-breast-raw", "Hähnchenbrust, roh", 108, 23.5, 0, 1.5, { label: "1 Filet", grams: 150 }),
  food("chicken-breast-cooked", "Hähnchenbrust, gegart", 165, 31, 0, 3.6, { label: "1 Filet", grams: 120 }),
  food("ground-beef", "Rinderhack, roh", 215, 20, 0, 15, { label: "1 Portion", grams: 125 }),
  food("salmon", "Lachs, roh", 208, 20, 0, 13, { label: "1 Filet", grams: 125 }),
  food("tuna-can", "Thunfisch im eigenen Saft", 110, 25, 0, 1, { label: "1 Dose", grams: 150 }),
  food("ham", "Kochschinken", 107, 18, 1, 3.5, { label: "1 Scheibe", grams: 20 }),
  food("salami", "Salami", 400, 21, 0.5, 35, { label: "1 Scheibe", grams: 10 }),
  food("egg", "Ei", 143, 12.6, 0.7, 9.5, { label: "1 Ei", grams: 60 }),
  food("tofu", "Tofu natur", 120, 13, 1.5, 7, { label: "1 Portion", grams: 100 }),
  food("whey", "Proteinpulver (Whey)", 375, 75, 7, 5, { label: "1 Messlöffel", grams: 30 }),

  food("low-fat-quark", "Magerquark", 67, 12, 4, 0.3, { label: "1 Becher", grams: 250 }),
  food("skyr", "Skyr", 63, 11, 4, 0.2, { label: "1 Becher", grams: 150 }),
  food("greek-yogurt", "Griechischer Joghurt 10 %", 130, 6, 4, 10, { label: "1 Portion", grams: 150 }),
  food("yogurt", "Naturjoghurt 3,5 %", 64, 3.5, 4.5, 3.5, { label: "1 Becher", grams: 150 }),
  food("cottage-cheese", "Körniger Frischkäse", 98, 12.3, 2.6, 4.3, { label: "1 Becher", grams: 200 }),
  food("milk-low-fat", "Milch 1,5 %", 47, 3.4, 4.9, 1.5, { label: "1 Glas", grams: 250 }),
  food("milk-whole", "Milch 3,5 %", 64, 3.3, 4.8, 3.5, { label: "1 Glas", grams: 250 }),
  food("oat-drink", "Haferdrink", 46, 1, 6.7, 1.5, { label: "1 Glas", grams: 250 }),
  food("gouda", "Gouda", 356, 25, 0, 28, { label: "1 Scheibe", grams: 25 }),
  food("mozzarella", "Mozzarella", 250, 18, 1, 19, { label: "1 Kugel", grams: 125 }),
  food("cream-cheese", "Frischkäse", 250, 5.5, 3, 24, { label: "1 Portion", grams: 30 }),

  food("banana", "Banane", 88, 1.2, 20, 0.2, { label: "1 Banane", grams: 120 }),
  food("apple", "Apfel", 54, 0.3, 11.4, 0.2, { label: "1 Apfel", grams: 150 }),
  food("orange", "Orange", 47, 0.9, 9.2, 0.1, { label: "1 Orange", grams: 150 }),
  food("strawberries", "Erdbeeren", 32, 0.7, 5.5, 0.4, { label: "1 Schale", grams: 150 }),
  food("blueberries", "Heidelbeeren", 57, 0.7, 14.5, 0.3, { label: "1 Handvoll", grams: 80 }),
  food("broccoli", "Brokkoli", 34, 2.8, 4, 0.4, { label: "1 Portion", grams: 200 }),
  food("tomato", "Tomate", 18, 0.9, 2.6, 0.2, { label: "1 Tomate", grams: 100 }),
  food("cucumber", "Gurke", 12, 0.6, 1.8, 0.2, { label: "1 Portion", grams: 100 }),
  food("bell-pepper", "Paprika", 31, 1, 6, 0.3, { label: "1 Schote", grams: 150 }),
  food("avocado", "Avocado", 160, 2, 2, 14.7, { label: "1 halbe", grams: 70 }),

  food("olive-oil", "Olivenöl", 884, 0, 0, 100, { label: "1 EL", grams: 10 }),
  food("butter", "Butter", 741, 0.7, 0.6, 83, { label: "1 Portion", grams: 10 }),
  food("peanut-butter", "Erdnussbutter", 588, 25, 20, 50, { label: "1 EL", grams: 15 }),
  food("almonds", "Mandeln", 589, 24, 5.4, 54, { label: "1 Handvoll", grams: 25 }),
  food("walnuts", "Walnüsse", 654, 15, 7, 65, { label: "1 Handvoll", grams: 25 }),
  food("hummus", "Hummus", 166, 7.9, 11, 9.6, { label: "1 Portion", grams: 50 }),

  food("pizza", "Pizza Margherita", 240, 10, 30, 9, { label: "1 Pizza", grams: 350 }),
  food("milk-chocolate", "Vollmilchschokolade", 535, 7.6, 59, 30, { label: "1 Riegel", grams: 25 }),
  food("chips", "Kartoffelchips", 536, 6.6, 53, 34, { label: "1 Handvoll", grams: 30 }),
  food("cola", "Cola", 42, 0, 10.6, 0, { label: "1 Glas", grams: 330 }),
  food("orange-juice", "Orangensaft", 45, 0.7, 10, 0.2, { label: "1 Glas", grams: 250 }),
  food("beer", "Bier", 43, 0.5, 3.6, 0, { label: "1 Flasche", grams: 500 }),
]);
