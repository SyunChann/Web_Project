import { kakaoConveniencePOST } from "@/lib/kakaoSkill";

export async function POST(request: Request) {
  return kakaoConveniencePOST(request);
}
