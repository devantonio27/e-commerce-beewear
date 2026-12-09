"use client";

import { MenuIcon, SearchIcon, UserIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useCategories } from "@/hooks/queries/use-categories";
import { authClient } from "@/lib/auth-client";

import { Cart } from "./cart";
import MenuSheet from "./menu-sheet";

export const Header = () => {
  const { data: session } = authClient.useSession();
  const { data: categories } = useCategories();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const firstName = session?.user?.name?.split(" ")[0];
  const greeting = firstName ? `Olá, ${firstName}!` : "Olá. Faça seu login!";

  return (
    <header className="lg:pt-8 lg:pb-9">
      <div className="flex items-center justify-between px-5 py-6 lg:px-11 lg:py-0">
        <div className="hidden flex-1 lg:flex">
          <Button
            variant="ghost"
            className="h-auto gap-3 px-0 text-base font-semibold hover:bg-transparent"
            onClick={() => setIsMenuOpen(true)}
          >
            <UserIcon className="size-6" />
            {greeting}
          </Button>
        </div>

        <Link href="/" aria-label="Página inicial">
          <Image
            src="/logo.svg"
            alt="BEWEAR"
            width={92}
            height={24}
            className="h-6 w-auto lg:h-[34px]"
            priority
          />
        </Link>

        <div className="flex flex-1 items-center justify-end gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Buscar"
            className="hidden lg:inline-flex"
          >
            <SearchIcon className="size-5" />
          </Button>
          <Separator
            orientation="vertical"
            className="bg-muted-foreground/30 hidden data-[orientation=vertical]:h-3.5 lg:block"
          />
          <Cart isOpen={isCartOpen} onOpenChange={setIsCartOpen} />
          <Separator
            orientation="vertical"
            className="bg-muted-foreground/30 data-[orientation=vertical]:h-3.5 lg:hidden"
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Abrir menu"
            className="lg:hidden"
            onClick={() => setIsMenuOpen(true)}
          >
            <MenuIcon className="size-6" />
          </Button>
        </div>
      </div>

      <nav className="mx-auto hidden max-w-[1128px] items-center justify-between px-11 pt-9 lg:flex">
        {categories?.map((category) => (
          <Link
            key={category.id}
            href={`/category/${category.slug}`}
            className="text-muted-foreground hover:text-foreground font-medium transition-colors"
          >
            {category.name}
          </Link>
        ))}
      </nav>

      <MenuSheet
        isOpen={isMenuOpen}
        onOpenChange={setIsMenuOpen}
        onOpenCart={() => setIsCartOpen(true)}
      />
    </header>
  );
};
