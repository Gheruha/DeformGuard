"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <TooltipProvider delayDuration={350}>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative shrink-0 rounded-full" aria-label="Change color theme">
                <Sun className="size-[1.125rem] dark:hidden" aria-hidden="true" />
                <Moon className="hidden size-[1.125rem] dark:block" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={8}>Change theme</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" sideOffset={8} className="w-44 rounded-xl p-1.5">
          <DropdownMenuLabel className="text-muted-foreground">Appearance</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={setTheme} aria-label="Color theme">
            <DropdownMenuRadioItem value="light" className="gap-2.5 rounded-lg py-2"><Sun aria-hidden="true" />Light</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark" className="gap-2.5 rounded-lg py-2"><Moon aria-hidden="true" />Dark</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system" className="gap-2.5 rounded-lg py-2"><Monitor aria-hidden="true" />System</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </TooltipProvider>
  );
}
