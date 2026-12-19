import { kakaoChickenPOST } from "@/lib/kakaoSkill";

export async function POST(request: Request) {
  return kakaoChickenPOST(request);
}
