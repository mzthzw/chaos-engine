import type { MutationType } from "./types";

export function mutationTagClass(type: MutationType): string {
  switch (type) {
    case "THE INVERSION":
      return "tag-INVERSION";
    case "DEAD ASSUMPTION":
      return "tag-ASSUMPTION";
    case "HISTORICAL LENS":
      return "tag-HISTORICAL";
    case "THE ALIEN":
      return "tag-ALIEN";
    case "BROKE USER":
      return "tag-BROKE";
    case "THE SKEPTIC":
      return "tag-SKEPTIC";
  }
}

export function mutationBorderClass(type: MutationType): string {
  switch (type) {
    case "THE INVERSION":
      return "border-INVERSION";
    case "DEAD ASSUMPTION":
      return "border-ASSUMPTION";
    case "HISTORICAL LENS":
      return "border-HISTORICAL";
    case "THE ALIEN":
      return "border-ALIEN";
    case "BROKE USER":
      return "border-BROKE";
    case "THE SKEPTIC":
      return "border-SKEPTIC";
  }
}
