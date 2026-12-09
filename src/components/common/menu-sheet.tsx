"use client";

import {
  HouseIcon,
  LogInIcon,
  LogOutIcon,
  ShoppingBagIcon,
  TruckIcon,
} from "lucide-react";
import Link from "next/link";
import { ReactNode } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCategories } from "@/hooks/queries/use-categories";
import { authClient } from "@/lib/auth-client";

interface MenuSheetProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onOpenCart: () => void;
}

const menuItemClassName =
  "h-auto w-full justify-start gap-3 px-4 py-3 text-sm font-medium";

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const MenuLink = ({
  href,
  icon,
  children,
}: {
  href: string;
  icon?: ReactNode;
  children: ReactNode;
}) => (
  <SheetClose asChild>
    <Button variant="ghost" className={menuItemClassName} asChild>
      <Link href={href}>
        {icon}
        {children}
      </Link>
    </Button>
  </SheetClose>
);

const MenuSheet = ({ isOpen, onOpenChange, onOpenCart }: MenuSheetProps) => {
  const { data: session } = authClient.useSession();
  const { data: categories } = useCategories();

  const handleOpenCart = () => {
    onOpenChange(false);
    onOpenCart();
  };

  const handleSignOut = async () => {
    await authClient.signOut();
    onOpenChange(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="gap-6 overflow-y-auto px-5 pt-6 pb-8">
        <SheetHeader className="flex h-11 justify-center p-0">
          <SheetTitle className="text-lg font-semibold">Menu</SheetTitle>
        </SheetHeader>

        {session?.user ? (
          <div className="flex items-center gap-3">
            <Avatar className="size-12">
              <AvatarImage src={session.user.image ?? undefined} />
              <AvatarFallback>{getInitials(session.user.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 leading-[1.4]">
              <p className="truncate font-semibold">{session.user.name}</p>
              <p className="text-muted-foreground truncate text-xs">
                {session.user.email}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">Olá. Faça seu login!</p>
            <SheetClose asChild>
              <Button asChild className="h-auto px-6 py-3">
                <Link href="/authentication">
                  Login
                  <LogInIcon />
                </Link>
              </Button>
            </SheetClose>
          </div>
        )}

        <Separator className="mx-auto max-w-[calc(100%-2.5rem)]" />

        <nav className="flex flex-col">
          <MenuLink href="/" icon={<HouseIcon />}>
            Início
          </MenuLink>
          <MenuLink href="/orders" icon={<TruckIcon />}>
            Meus Pedidos
          </MenuLink>
          <Button
            variant="ghost"
            className={menuItemClassName}
            onClick={handleOpenCart}
          >
            <ShoppingBagIcon />
            Sacola
          </Button>
        </nav>

        <Separator className="mx-auto max-w-[calc(100%-2.5rem)]" />

        <nav className="flex flex-col gap-1">
          {categories?.map((category) => (
            <MenuLink key={category.id} href={`/category/${category.slug}`}>
              {category.name}
            </MenuLink>
          ))}
        </nav>

        {session?.user && (
          <>
            <Separator className="mx-auto max-w-[calc(100%-2.5rem)]" />
            <Button
              variant="ghost"
              className={`${menuItemClassName} text-muted-foreground`}
              onClick={handleSignOut}
            >
              <LogOutIcon />
              Sair da conta
            </Button>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default MenuSheet;
