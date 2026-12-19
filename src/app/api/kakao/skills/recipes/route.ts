import { kakaoRecipesPOST } from "@/lib/kakaoSkill";

export async function POST(request: Request) {
  return kakaoRecipesPOST(request);
}
