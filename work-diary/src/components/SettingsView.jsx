import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useTheme } from "@/components/theme-provider";
import { Moon, Sun, Laptop } from "lucide-react";

export function SettingsView() {
    const { setTheme, theme } = useTheme();

    return (
        <div className="flex-1 p-4 md:p-8 pt-6 overflow-y-auto">
            <div className="max-w-2xl mx-auto space-y-8">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Einstellungen</h2>
                    <p className="text-muted-foreground">
                        Verwalte deine App-Einstellungen und Präferenzen.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Darstellung</CardTitle>
                        <CardDescription>
                            Wähle das Erscheinungsbild der App. Wechsel zwischen hellem und dunklem Modus.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <RadioGroup
                            defaultValue={theme}
                            onValueChange={(value) => setTheme(value)}
                            className="grid grid-cols-3 gap-4"
                        >
                            <div>
                                <RadioGroupItem value="light" id="light" className="peer sr-only" />
                                <Label
                                    htmlFor="light"
                                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                                >
                                    <Sun className="mb-3 h-6 w-6" />
                                    Light
                                </Label>
                            </div>
                            <div>
                                <RadioGroupItem value="dark" id="dark" className="peer sr-only" />
                                <Label
                                    htmlFor="dark"
                                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                                >
                                    <Moon className="mb-3 h-6 w-6" />
                                    Dark
                                </Label>
                            </div>
                            <div>
                                <RadioGroupItem value="system" id="system" className="peer sr-only" />
                                <Label
                                    htmlFor="system"
                                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                                >
                                    <Laptop className="mb-3 h-6 w-6" />
                                    System
                                </Label>
                            </div>
                        </RadioGroup>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Über die App</CardTitle>
                        <CardDescription>
                            Informationen zur aktuellen Version und Änderungen.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex justify-between items-center border-b border-border pb-4">
                            <span className="font-medium">Version</span>
                            <span className="text-muted-foreground">1.0.0</span>
                        </div>

                        <div>
                            <h4 className="font-semibold mb-2 text-sm">Changelog</h4>
                            <div className="space-y-4 text-sm text-muted-foreground">
                                <div>
                                    <p className="font-medium text-foreground">v1.0.0</p>
                                    <ul className="list-disc pl-4 space-y-1 mt-1">
                                        <li>Neues Design: Modernes UI mit Shadcn/ui Komponenten.</li>
                                        <li>Themes: Neuer "Post-It" Light Mode und optimierter Dark Mode.</li>
                                        <li>Tags: Case-insensitive, anklickbar zum Filtern, im Titel ausgeblendet.</li>
                                        <li>Mobile Optimierung: Verbesserte Darstellung auf kleinen Bildschirmen, dynamische Spaltenhöhen.</li>
                                        <li>Fokus-Modus: Überarbeiteter Fokus-Modus mit Schnellzugriff.</li>
                                        <li>Shortcuts: Strg+S zum Speichern im Editor.</li>
                                        <li>Verbesserungen: Wochentags-Hervorhebung, Scrollbars im Verlauf und diverse Bugfixes.</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
