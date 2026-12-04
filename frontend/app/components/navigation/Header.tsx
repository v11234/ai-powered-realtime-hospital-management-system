import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Link, useLocation } from "react-router";
import { authClient } from "@/lib/auth-client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";
import Notifications from "./Notifications";

const Header = () => {
  const { pathname } = useLocation();
  const { data: session } = authClient.useSession();

  const segments = pathname.split("/").filter(Boolean);
  const rawTitle = segments.includes("profile")
    ? "Profile"
    : (segments[segments.length - 1] || "Dashboard").replace(/-/g, " ");

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-background/85 backdrop-blur-md w-full px-3 sm:px-5">
      <SidebarTrigger className="size-9 shrink-0" />
      <Separator orientation="vertical" className="h-6 hidden sm:block" />
      <div className="flex items-center justify-between gap-2 w-full min-w-0">
        <div className="flex flex-col min-w-0">
          <h1 className="capitalize font-bold text-base sm:text-lg truncate">
            {rawTitle}
          </h1>
          <p className="text-xs text-muted-foreground truncate hidden sm:block">
            Welcome back, {session?.user.role === "doctor" ? "Dr. " : ""}
            {session?.user.name}
          </p>
        </div>
        <div className="flex gap-1.5 sm:gap-2 items-center shrink-0">
          <ThemeToggle />
          {session?.user && <Notifications user={session.user} />}
          <Separator orientation="vertical" className="h-6 hidden sm:block" />
          <Link
            to={`/profile/${session?.user.id}`}
            className={
              buttonVariants({
                variant: "ghost",
              }) + " flex items-center gap-2 rounded-lg px-1.5 sm:px-2.5 h-11"
            }
          >
            <Avatar className="h-8 w-8 rounded-lg ring-1 ring-border">
              <AvatarImage
                src={session?.user.image || ""}
                alt={session?.user.name}
              />
              <AvatarFallback className="rounded-lg text-primary font-semibold text-xs">
                {session?.user.name
                  ?.split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2) || "U"}
              </AvatarFallback>
            </Avatar>

            <div className="hidden md:grid flex-1 text-left text-sm leading-tight max-w-36">
              <span className="truncate font-semibold">
                {session?.user.name}
              </span>
              <span className="truncate text-xs text-muted-foreground capitalize">
                {session?.user.role?.replace("_", " ")}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
