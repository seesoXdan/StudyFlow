import Link from "next/link";
import { MapPinOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <EmptyState
      icon={MapPinOff}
      title="없어진 화면이에요"
      description="메뉴를 정리하면서 주소가 바뀌었어요. 홈에서 다시 찾아 주세요."
      action={
        <Button asChild>
          <Link href="/">홈으로 가기</Link>
        </Button>
      }
    />
  );
}
