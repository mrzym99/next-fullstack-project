// src/components/layout/UserMenu.tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { signOut } from "@/server/auth";

export default function UserMenu({ user }: { user: { name?: string | null; image?: string | null } }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="size-7">
        <AvatarImage src={user.image ?? undefined} alt={user.name ?? ""} />
        <AvatarFallback>{(user.name ?? "?").slice(0, 1)}</AvatarFallback>
      </Avatar>
      <span className="hidden text-foreground sm:inline">{user.name}</span>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}
      >
        <Button type="submit" variant="ghost" size="sm">
          退出
        </Button>
      </form>
    </div>
  );
}
