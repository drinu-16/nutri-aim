import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  Plus,
  Trash2,
  Star,
  Target,
  Flame,
  TrendingUp,
  Settings as SettingsIcon,
  Apple,
  Scale,
  Sparkles,
  Camera,
  Loader2,
  Calendar as CalendarIcon,
  Pencil,
  Download,
} from "lucide-react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";

import { useTracker } from "@/hooks/use-tracker";
import { dayKey, isSameDay, recommendedMacros, computeBMI, bmiCategory, type FoodEntry, type Goals, type WeightEntry } from "@/lib/storage";

export const Route = createFileRoute("/")({
  component: Index,
});



function Index() {
  const t = useTracker();
  if (!t.mounted) return <div className="min-h-screen bg-background" />;

  const today = t.entries.filter((e) => isSameDay(e.timestamp));
  const totals = today.reduce(
    (a, e) => ({
      calories: a.calories + e.calories,
      protein: a.protein + e.protein,
      carbs: a.carbs + e.carbs,
      fat: a.fat + e.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
  const remaining = Math.max(0, t.goals.calories - totals.calories);
  const pct = Math.min(100, (totals.calories / t.goals.calories) * 100);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Toaster position="top-center" />
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <Apple className="h-5 w-5" />
            <h1 className="text-lg font-semibold tracking-tight">Calorie</h1>
          </div>
          <div className="flex items-center gap-2">
            <WeightDialog
              latest={t.weights[0]}
              onAdd={(w) => {
                t.addWeight(w);
                toast.success("Weight logged", { description: `${w.weight} ${w.unit}` });
              }}
              trigger={
                <Button variant="outline" size="default" className="gap-1.5 h-10 px-3">
                  <Scale className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    {t.weights[0]
                      ? `${t.weights[0].weight} ${t.weights[0].unit}`
                      : "Weight"}
                  </span>
                </Button>
              }
            />
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10"
              aria-label="Download all data"
              onClick={() => downloadAllData(t.entries, t.goals, t.favorites, t.weights)}
            >
              <Download className="h-5 w-5" />
            </Button>
            <SettingsDialog goals={t.goals} onSave={t.updateGoals} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        {/* Hero summary — live updates */}
        <section className="grid gap-4 md:grid-cols-3">
          <Card className="md:col-span-2">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5" /> Today
              </CardDescription>
              <CardTitle className="text-4xl font-light tabular-nums">
                {Math.round(totals.calories)}
                <span className="text-base text-muted-foreground font-normal">
                  {" "}
                  / {t.goals.calories} kcal
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Progress value={pct} className="h-2" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{Math.round(remaining)} remaining</span>
                <span>{Math.round(pct)}% of goal</span>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2">
                <MacroBar label="Protein" value={totals.protein} goal={t.goals.protein} unit="g" />
                <MacroBar label="Carbs" value={totals.carbs} goal={t.goals.carbs} unit="g" />
                <MacroBar label="Fat" value={totals.fat} goal={t.goals.fat} unit="g" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5" /> Goal
              </CardDescription>
              <CardTitle className="text-2xl font-light capitalize">
                {t.goals.weightGoal === "lose"
                  ? "Lose weight"
                  : t.goals.weightGoal === "gain"
                    ? "Gain weight"
                    : "Maintain"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <MacroRing totals={totals} goals={t.goals} />
            </CardContent>
          </Card>
        </section>

        {/* Weight summary */}
        <section>
          <WeightSummary
            weights={t.weights}
            heightCm={t.goals.heightCm}
            onAdd={(w) => {
              t.addWeight(w);
              toast.success("Weight logged", { description: `${w.weight} ${w.unit}` });
            }}
          />
        </section>

        {/* Quick add */}
        <QuickAdd
          onAdd={(e) => {
            t.addEntry(e);
            toast.success(`Added ${e.name}`, { description: `+${e.calories} kcal` });
          }}
          onAddFav={(e) => t.addFavorite(e as FoodEntry)}
        />


        <Tabs defaultValue="today">
          <TabsList>
            <TabsTrigger value="today">Today</TabsTrigger>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
            <TabsTrigger value="stats">Stats</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="space-y-3">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium">Today's log</CardTitle>
                <span className="text-sm tabular-nums text-muted-foreground">
                  {today.length} {today.length === 1 ? "item" : "items"}
                </span>
              </CardHeader>
              <CardContent className="pt-0">
                {today.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">Nothing logged yet.</p>
                ) : (
                  <ul className="divide-y">
                    {[...today]
                      .sort((a, b) => b.timestamp - a.timestamp)
                      .map((e) => (
                        <li
                          key={e.id}
                          className="flex items-center justify-between py-2 text-sm gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium">{e.name}</div>
                            <div className="text-xs text-muted-foreground tabular-nums">
                              P {e.protein}g · C {e.carbs}g · F {e.fat}g
                            </div>
                          </div>
                          <TimeEdit
                            timestamp={e.timestamp}
                            onChange={(ts) => t.updateEntry(e.id, { timestamp: ts })}
                          />
                          <span className="tabular-nums shrink-0">{e.calories}</span>
                          <EntryEdit
                            entry={e}
                            onSave={(patch) => {
                              t.updateEntry(e.id, patch);
                              toast.success("Updated");
                            }}
                          />
                          <FavoriteButton
                            entry={e}
                            favorites={t.favorites}
                            onAdd={() => {
                              t.addFavorite(e);
                              toast.success("Saved to favourites", { description: e.name });
                            }}
                          />
                          <button
                            onClick={() => {
                              t.removeEntry(e.id);
                              toast("Removed");
                            }}
                            className="text-muted-foreground hover:text-destructive shrink-0"
                            aria-label="Remove"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="favorites">
            <FavoritesPanel
              favorites={t.favorites}
              onAdd={(e) => {
                t.addEntry(e);
                toast.success(`Added ${e.name}`, { description: `+${e.calories} kcal` });
              }}
              onUpdate={t.updateFavorite}
              onRemove={t.removeFavorite}
            />
          </TabsContent>

          <TabsContent value="stats">
            <StatsPanel entries={t.entries} goals={t.goals} weights={t.weights} onRemoveWeight={t.removeWeight} />
          </TabsContent>

          <TabsContent value="history">
            <HistoryPanel
              entries={t.entries}
              goals={t.goals}
              favorites={t.favorites}
              onRemove={t.removeEntry}
              onUpdate={t.updateEntry}
              onFavorite={(e) => {
                t.addFavorite(e);
                toast.success("Saved to favourites", { description: e.name });
              }}
              onAdd={(e) => {
                t.addEntry(e);
                toast.success(`Added ${e.name}`);
              }}
            />
          </TabsContent>

        </Tabs>
      </main>
    </div>
  );
}

function MacroBar({
  label,
  value,
  goal,
  unit,
}: {
  label: string;
  value: number;
  goal: number;
  unit: string;
}) {
  const pct = Math.min(100, (value / goal) * 100);
  const over = value > goal;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className={over ? "text-destructive font-medium" : "text-muted-foreground"}>
          {label}
        </span>
        <span className={`tabular-nums ${over ? "text-destructive font-medium" : ""}`}>
          {Math.round(value)}/{goal}
          {unit}
        </span>
      </div>
      <Progress value={pct} className="h-1.5" />
    </div>
  );
}

function MacroRing({
  totals,
  goals,
}: {
  totals: { protein: number; carbs: number; fat: number };
  goals: Goals;
}) {
  const macros = [
    {
      name: "Protein",
      grams: totals.protein,
      goal: goals.protein,
      kcal: totals.protein * 4,
      color: "var(--chart-1)",
    },
    {
      name: "Carbs",
      grams: totals.carbs,
      goal: goals.carbs,
      kcal: totals.carbs * 4,
      color: "var(--chart-2)",
    },
    {
      name: "Fat",
      grams: totals.fat,
      goal: goals.fat,
      kcal: totals.fat * 9,
      color: "var(--chart-4)",
    },
  ];
  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {macros.map((m) => {
          const pct = m.goal > 0 ? (m.grams / m.goal) * 100 : 0;
          const pctRounded = Math.round(pct);
          const over = m.grams > m.goal;
          const eatenWidth = Math.min(100, pct);
          const overWidth = over ? Math.min(100, ((m.grams - m.goal) / m.goal) * 100) : 0;
          const left = Math.max(0, m.goal - m.grams);
          return (
            <li key={m.name} className="space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ background: m.color }}
                  aria-hidden
                />
                <span className={over ? "text-destructive font-medium" : "text-foreground"}>
                  {m.name}
                </span>
                <span
                  className={`ml-auto tabular-nums ${over ? "text-destructive font-medium" : "text-muted-foreground"}`}
                >
                  {Math.round(m.grams)}g / {m.goal}g
                </span>
                <span
                  className={`tabular-nums w-12 text-right font-medium ${
                    over ? "text-destructive" : "text-foreground"
                  }`}
                >
                  {pctRounded}%
                </span>
              </div>
              <div className="relative h-2.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 rounded-full transition-all"
                  style={{ width: `${eatenWidth}%`, background: m.color }}
                />
                {over && (
                  <div
                    className="absolute inset-y-0 rounded-r-full bg-destructive/70"
                    style={{ left: `${eatenWidth}%`, width: `${overWidth}%` }}
                  />
                )}
              </div>
              <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
                <span>{over ? `+${Math.round(m.grams - m.goal)}g over` : `${Math.round(left)}g left`}</span>
                <span>{Math.round(m.kcal)} kcal</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FavoriteButton({
  entry,
  favorites,
  onAdd,
}: {
  entry: FoodEntry;
  favorites: FoodEntry[];
  onAdd: () => void;
}) {
  const isFav = favorites.some((f) => f.name.toLowerCase() === entry.name.toLowerCase());
  return (
    <button
      onClick={() => {
        if (isFav) {
          toast("Already in favourites", { description: entry.name });
          return;
        }
        onAdd();
      }}
      className={
        isFav
          ? "text-yellow-500 shrink-0"
          : "text-muted-foreground hover:text-foreground shrink-0"
      }
      aria-label={isFav ? "Already a favourite" : "Save as favourite"}
      title={isFav ? "Already a favourite" : "Save as favourite"}
    >
      <Star className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
    </button>
  );
}

function TimeEdit({
  timestamp,
  onChange,
}: {
  timestamp: number;
  onChange: (ts: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const d = new Date(timestamp);
  const value = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const label = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="text-xs tabular-nums text-muted-foreground hover:text-foreground rounded px-1.5 py-0.5 hover:bg-accent shrink-0"
          aria-label="Edit time"
        >
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="end">
        <Input
          type="time"
          defaultValue={value}
          onChange={(e) => {
            const [hh, mm] = e.target.value.split(":").map((v) => Number(v));
            if (isNaN(hh) || isNaN(mm)) return;
            const next = new Date(timestamp);
            next.setHours(hh, mm, 0, 0);
            onChange(next.getTime());
          }}
          onBlur={() => setOpen(false)}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}

function EntryEdit({
  entry,
  onSave,
  triggerClassName,
}: {
  entry: FoodEntry;
  onSave: (patch: Partial<Omit<FoodEntry, "id">>) => void;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(entry.name);
  const [calories, setCalories] = useState(String(entry.calories));
  const [protein, setProtein] = useState(String(entry.protein));
  const [carbs, setCarbs] = useState(String(entry.carbs));
  const [fat, setFat] = useState(String(entry.fat));
  const toLocal = (ts: number) => {
    const d = new Date(ts);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const [when, setWhen] = useState(toLocal(entry.timestamp));

  const reset = () => {
    setName(entry.name);
    setCalories(String(entry.calories));
    setProtein(String(entry.protein));
    setCarbs(String(entry.carbs));
    setFat(String(entry.fat));
    setWhen(toLocal(entry.timestamp));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>
        <button
          className={triggerClassName ?? "text-muted-foreground hover:text-foreground shrink-0"}
          aria-label="Edit entry"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Edit entry</DialogTitle>
          <DialogDescription>Update name, time, calories, or macros.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="ee-name">Name</Label>
            <Input id="ee-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ee-when">When</Label>
            <Input
              id="ee-when"
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="ee-cal">Calories</Label>
              <Input
                id="ee-cal"
                type="number"
                inputMode="numeric"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ee-p">Protein (g)</Label>
              <Input
                id="ee-p"
                type="number"
                inputMode="numeric"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ee-c">Carbs (g)</Label>
              <Input
                id="ee-c"
                type="number"
                inputMode="numeric"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ee-f">Fat (g)</Label>
              <Input
                id="ee-f"
                type="number"
                inputMode="numeric"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const trimmed = name.trim();
              if (!trimmed) {
                toast.error("Name required");
                return;
              }
              const ts = when ? new Date(when).getTime() : entry.timestamp;
              onSave({
                name: trimmed,
                calories: Number(calories) || 0,
                protein: Number(protein) || 0,
                carbs: Number(carbs) || 0,
                fat: Number(fat) || 0,
                timestamp: isNaN(ts) ? entry.timestamp : ts,
              });
              setOpen(false);
            }}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


function QuickAdd({
  onAdd,
  onAddFav,
}: {
  onAdd: (e: Omit<FoodEntry, "id" | "timestamp"> & { timestamp?: number }) => void;
  onAddFav: (e: Omit<FoodEntry, "id" | "timestamp">) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [amount, setAmount] = useState("");
  const [scanning, setScanning] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const plateRef = useRef<HTMLInputElement>(null);
  const [plateItems, setPlateItems] = useState<
    Array<{ item: string; estimatedAmount?: string; calories: number }>
  >([]);
  const [ingredients, setIngredients] = useState("");
  const [computing, setComputing] = useState(false);
  const [time, setTime] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  });

  const handleImage = async (file: File) => {
    setScanning(true);
    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      setPreviewUrl(dataUrl);
      const res = await fetch("/api/analyze-food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: dataUrl, amount }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      if (data.name) setName(String(data.name).slice(0, 60));
      if (data.calories != null) setCalories(String(Math.round(data.calories)));
      if (data.protein != null) setProtein(String(Math.round(data.protein)));
      if (data.carbs != null) setCarbs(String(Math.round(data.carbs)));
      if (data.fat != null) setFat(String(Math.round(data.fat)));
      toast.success("Food identified", {
        description: data.assumedAmount ? `Assumed: ${data.assumedAmount}` : undefined,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to analyze";
      toast.error("Couldn't scan food", { description: msg.slice(0, 140) });
    } finally {
      setScanning(false);
    }
  };

  const handlePlateImage = async (file: File) => {
    setScanning(true);
    setPlateItems([]);
    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      setPreviewUrl(dataUrl);
      const res = await fetch("/api/analyze-plate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: dataUrl }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      if (data.name) setName(String(data.name).slice(0, 60));
      if (data.calories != null) setCalories(String(Math.round(data.calories)));
      if (data.protein != null) setProtein(String(Math.round(data.protein)));
      if (data.carbs != null) setCarbs(String(Math.round(data.carbs)));
      if (data.fat != null) setFat(String(Math.round(data.fat)));
      if (Array.isArray(data.items)) setPlateItems(data.items);
      const n = Array.isArray(data.items) ? data.items.length : 0;
      toast.success("Plate analyzed", {
        description: n ? `${n} item${n === 1 ? "" : "s"} detected` : undefined,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to analyze";
      toast.error("Couldn't analyze plate", { description: msg.slice(0, 140) });
    } finally {
      setScanning(false);
    }
  };


  const computeFromIngredients = async () => {
    if (!ingredients.trim()) return;
    setComputing(true);
    try {
      const res = await fetch("/api/analyze-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients, name: name.trim() || undefined }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      if (data.name) setName(String(data.name).slice(0, 60));
      if (data.calories != null) setCalories(String(Math.round(data.calories)));
      if (data.protein != null) setProtein(String(Math.round(data.protein)));
      if (data.carbs != null) setCarbs(String(Math.round(data.carbs)));
      if (data.fat != null) setFat(String(Math.round(data.fat)));
      const items = Array.isArray(data.breakdown) ? data.breakdown.length : 0;
      toast.success("Meal calculated", {
        description: items ? `${items} ingredient${items === 1 ? "" : "s"}` : undefined,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to compute";
      toast.error("Couldn't calculate meal", { description: msg.slice(0, 140) });
    } finally {
      setComputing(false);
    }
  };



  const submit = (saveFav?: boolean) => {
    if (!name.trim() || !calories) return;
    const [hh, mm] = time.split(":").map((v) => Number(v));
    const ts = new Date();
    if (!isNaN(hh) && !isNaN(mm)) ts.setHours(hh, mm, 0, 0);
    const entry = {
      name: name.trim().slice(0, 60),
      calories: Math.max(0, Math.round(Number(calories) || 0)),
      protein: Math.max(0, Math.round(Number(protein) || 0)),
      carbs: Math.max(0, Math.round(Number(carbs) || 0)),
      fat: Math.max(0, Math.round(Number(fat) || 0)),
      timestamp: ts.getTime(),
    };
    onAdd(entry);
    if (saveFav) onAddFav(entry);
    setName("");
    setCalories("");
    setProtein("");
    setCarbs("");
    setFat("");
    setAmount("");
    setPreviewUrl(null);
    setPlateItems([]);
    setIngredients("");
    const d = new Date();
    setTime(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
    setOpen(false);
  };


  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">Quick log</div>
            <div className="text-xs text-muted-foreground">Scan, tap a favorite, or add new</div>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1">
                <Plus className="h-4 w-4" /> Log food
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log food</DialogTitle>
                <DialogDescription>
                  Scan with your camera or enter manually. Macros are optional.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-3">
                {/* AI scan */}
                <div className="rounded-md border border-dashed p-3 space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">Scan with AI</span>
                  </div>
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Estimated amount (optional)</Label>
                    <Input
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder='e.g. "150g", "1 cup", "medium"'
                      maxLength={40}
                    />
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImage(f);
                      e.target.value = "";
                    }}
                  />
                  <input
                    ref={plateRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handlePlateImage(f);
                      e.target.value = "";
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="gap-1.5"
                      disabled={scanning}
                      onClick={() => fileRef.current?.click()}
                    >
                      {scanning ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Camera className="h-4 w-4" />
                      )}
                      Single food
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="gap-1.5"
                      disabled={scanning}
                      onClick={() => plateRef.current?.click()}
                    >
                      {scanning ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Camera className="h-4 w-4" />
                      )}
                      Whole plate
                    </Button>
                    {previewUrl && (
                      <img
                        src={previewUrl}
                        alt="Scanned food"
                        className="h-12 w-12 rounded object-cover border"
                      />
                    )}
                  </div>
                  {plateItems.length > 0 && (
                    <ul className="rounded border bg-muted/30 p-2 text-xs space-y-1 max-h-40 overflow-auto">
                      {plateItems.map((it, i) => (
                        <li key={i} className="flex items-center justify-between gap-2">
                          <span className="truncate">
                            <span className="font-medium">{it.item}</span>
                            {it.estimatedAmount ? (
                              <span className="text-muted-foreground"> · {it.estimatedAmount}</span>
                            ) : null}
                          </span>
                          <span className="tabular-nums shrink-0">
                            {Math.round(it.calories)} kcal
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>


                {/* Build from ingredients */}
                <div className="rounded-md border border-dashed p-3 space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">Build from ingredients</span>
                  </div>
                  <Textarea
                    value={ingredients}
                    onChange={(e) => setIngredients(e.target.value)}
                    placeholder={"One per line, with amounts when possible:\n2 eggs\n100g spinach\n1 tbsp olive oil"}
                    rows={4}
                    maxLength={1000}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="gap-1.5"
                    disabled={computing || !ingredients.trim()}
                    onClick={computeFromIngredients}
                  >
                    {computing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {computing ? "Calculating…" : "Calculate calories"}
                  </Button>
                </div>




                <div className="grid gap-1.5">
                  <Label>Name</Label>
                  <Input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Greek yogurt"
                    maxLength={60}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1.5">
                    <Label>Calories</Label>
                    <Input
                      type="number"
                      inputMode="numeric"
                      value={calories}
                      onChange={(e) => setCalories(e.target.value)}
                      placeholder="0"
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Time</Label>
                    <Input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Protein (g)</Label>
                    <Input
                      type="number"
                      value={protein}
                      onChange={(e) => setProtein(e.target.value)}
                      placeholder="0"
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Carbs (g)</Label>
                    <Input
                      type="number"
                      value={carbs}
                      onChange={(e) => setCarbs(e.target.value)}
                      placeholder="0"
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Fat (g)</Label>
                    <Input
                      type="number"
                      value={fat}
                      onChange={(e) => setFat(e.target.value)}
                      placeholder="0"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => submit(true)}>
                  <Star className="h-4 w-4" /> Save & log
                </Button>
                <Button onClick={() => submit(false)}>Log</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

      </CardContent>
    </Card>
  );
}

function StatsPanel({
  entries,
  goals,
  weights,
  onRemoveWeight,
}: {
  entries: FoodEntry[];
  goals: Goals;
  weights: WeightEntry[];
  onRemoveWeight: (id: string) => void;
}) {
  const last7 = useMemo(() => {
    const days: { day: string; label: string; calories: number; protein: number; carbs: number; fat: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = dayKey(d.getTime());
      const dayEntries = entries.filter((e) => dayKey(e.timestamp) === k);
      days.push({
        day: k,
        label: d.toLocaleDateString(undefined, { weekday: "short" }),
        calories: dayEntries.reduce((a, e) => a + e.calories, 0),
        protein: dayEntries.reduce((a, e) => a + e.protein, 0),
        carbs: dayEntries.reduce((a, e) => a + e.carbs, 0),
        fat: dayEntries.reduce((a, e) => a + e.fat, 0),
      });
    }
    return days;
  }, [entries]);

  const avg = Math.round(last7.reduce((a, d) => a + d.calories, 0) / 7);
  const onTarget = last7.filter(
    (d) => d.calories > 0 && Math.abs(d.calories - goals.calories) <= goals.calories * 0.1,
  ).length;
  const streak = useMemo(() => {
    let s = 0;
    for (let i = last7.length - 1; i >= 0; i--) {
      if (last7[i].calories > 0) s++;
      else break;
    }
    return s;
  }, [last7]);

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader className="pb-1">
          <CardDescription>7-day avg</CardDescription>
          <CardTitle className="text-2xl font-light tabular-nums">{avg} kcal</CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader className="pb-1">
          <CardDescription>Days on target</CardDescription>
          <CardTitle className="text-2xl font-light tabular-nums">{onTarget} / 7</CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader className="pb-1">
          <CardDescription className="flex items-center gap-1">
            <TrendingUp className="h-3.5 w-3.5" /> Logging streak
          </CardDescription>
          <CardTitle className="text-2xl font-light tabular-nums">{streak} days</CardTitle>
        </CardHeader>
      </Card>

      <Card className="md:col-span-3">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Calories — last 7 days</CardTitle>
        </CardHeader>
        <CardContent className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={last7} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--muted-foreground)" fontSize={12} />
              <Tooltip
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Line
                type="monotone"
                dataKey="calories"
                stroke="var(--foreground)"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="md:col-span-3">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Macros — last 7 days (g)</CardTitle>
        </CardHeader>
        <CardContent className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={last7} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--muted-foreground)" fontSize={12} />
              <Tooltip
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="protein" stackId="a" fill="var(--chart-1)" />
              <Bar dataKey="carbs" stackId="a" fill="var(--chart-2)" />
              <Bar dataKey="fat" stackId="a" fill="var(--chart-4)" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="md:col-span-3">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-1.5">
            <Scale className="h-3.5 w-3.5" /> Weight log
          </CardTitle>
          {weights.length > 0 && (
            <span className="text-xs text-muted-foreground tabular-nums">
              Latest {weights[0].weight} {weights[0].unit}
            </span>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {weights.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              No weigh-ins yet. Tap the scale icon in the header to log one.
            </p>
          ) : (
            <>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={[...weights]
                      .sort((a, b) => a.timestamp - b.timestamp)
                      .map((w) => ({
                        label: new Date(w.timestamp).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        }),
                        weight: w.weight,
                      }))}
                    margin={{ top: 5, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} domain={["auto", "auto"]} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="var(--chart-2)"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <ul className="divide-y max-h-48 overflow-auto">
                {weights.map((w) => (
                  <li key={w.id} className="flex items-center justify-between py-2 text-sm">
                    <div>
                      <span className="font-medium tabular-nums">
                        {w.weight} {w.unit}
                      </span>
                      {w.note && (
                        <span className="text-xs text-muted-foreground ml-2">{w.note}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">
                        {new Date(w.timestamp).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <button
                        onClick={() => onRemoveWeight(w.id)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove weigh-in"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function WeightSummary({
  weights,
  heightCm,
  onAdd,
}: {
  weights: WeightEntry[];
  heightCm?: number;
  onAdd: (w: Omit<WeightEntry, "id" | "timestamp">) => void;
}) {
  const sorted = useMemo(() => [...weights].sort((a, b) => a.timestamp - b.timestamp), [weights]);
  const latest = sorted[sorted.length - 1];
  const previous = sorted[sorted.length - 2];
  const first = sorted[0];
  const delta = latest && previous ? latest.weight - previous.weight : 0;
  const net = latest && first ? latest.weight - first.weight : 0;

  const latestBMI = latest && heightCm ? computeBMI(latest.weight, latest.unit, heightCm) : null;
  const prevBMI = previous && heightCm ? computeBMI(previous.weight, previous.unit, heightCm) : null;
  const firstBMI = first && heightCm ? computeBMI(first.weight, first.unit, heightCm) : null;
  const bmiDelta = latestBMI && prevBMI ? Math.round((latestBMI - prevBMI) * 10) / 10 : 0;
  const bmiNet = latestBMI && firstBMI ? Math.round((latestBMI - firstBMI) * 10) / 10 : 0;

  const chartData = useMemo(
    () =>
      sorted.map((w) => ({
        label: new Date(w.timestamp).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        weight: w.weight,
      })),
    [sorted],
  );

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid place-items-center h-10 w-10 rounded-full bg-secondary">
              <Scale className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">Current weight</div>
              {latest ? (
                <div className="flex flex-col">
                  <div className="flex items-baseline gap-2">
                    <div className="text-2xl font-light tabular-nums">
                      {latest.weight}
                      <span className="text-sm text-muted-foreground font-normal"> {latest.unit}</span>
                    </div>
                    {previous && (
                      <div
                        className={`text-xs tabular-nums ${
                          delta === 0
                            ? "text-muted-foreground"
                            : delta < 0
                              ? "text-[color:var(--chart-2)]"
                              : "text-destructive"
                        }`}
                      >
                        {delta > 0 ? "+" : ""}
                        {delta.toFixed(1)} {latest.unit}
                      </div>
                    )}
                  </div>
                  {first && first.id !== latest.id && (
                    <div
                      className={`text-xs tabular-nums ${
                        net === 0
                          ? "text-muted-foreground"
                          : net < 0
                            ? "text-[color:var(--chart-2)]"
                            : "text-destructive"
                      }`}
                    >
                      {net > 0 ? "+" : ""}{net.toFixed(1)} {latest.unit} since first log
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No weigh-ins yet</div>
              )}
            </div>
          </div>

          <div className="ml-auto shrink-0">
            <WeightDialog
              latest={latest}
              onAdd={onAdd}
              trigger={
                <Button size="sm" variant="outline" className="gap-1">
                  <Plus className="h-4 w-4" /> Weigh in
                </Button>
              }
            />
          </div>
        </div>

        {chartData.length > 1 && (
          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} tickMargin={8} />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  domain={["auto", "auto"]}
                  tickFormatter={(v: number) => `${v} ${latest?.unit ?? "kg"}`}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(value: number) => [`${value} ${latest?.unit ?? "kg"}`, "Weight"]}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="var(--chart-2)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {latestBMI && (
          <div className="rounded-xl border bg-card p-4 space-y-2 shadow-sm">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">BMI</span>
              <span className="ml-auto text-sm font-medium tabular-nums">{latestBMI}</span>
              <span className="text-xs text-muted-foreground">{bmiCategory(latestBMI)}</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
              {prevBMI && (
                <span
                  className={bmiDelta === 0 ? "" : bmiDelta < 0 ? "text-[color:var(--chart-2)]" : "text-destructive"}
                >
                  {bmiDelta > 0 ? "+" : ""}{bmiDelta.toFixed(1)} since last weigh-in
                </span>
              )}
              {firstBMI && first.id !== latest.id && (
                <span
                  className={bmiNet === 0 ? "" : bmiNet < 0 ? "text-[color:var(--chart-2)]" : "text-destructive"}
                >
                  {bmiNet > 0 ? "+" : ""}{bmiNet.toFixed(1)} since first log
                </span>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function WeightDialog({
  latest,
  onAdd,
  trigger,
}: {
  latest?: WeightEntry;
  onAdd: (w: Omit<WeightEntry, "id" | "timestamp"> & { timestamp?: number }) => void;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [weight, setWeight] = useState("");
  const [unit, setUnit] = useState<"kg" | "lb">(latest?.unit ?? "kg");
  const [note, setNote] = useState("");
  const [date, setDate] = useState<Date>(() => new Date());
  const [dateOpen, setDateOpen] = useState(false);

  // Reset to today whenever the dialog opens
  const handleOpenChange = (v: boolean) => {
    if (v) setDate(new Date());
    setOpen(v);
  };

  const submit = () => {
    const n = Number(weight);
    if (!n || n <= 0) return;
    // Preserve the time-of-day on a chosen past date so ordering stays stable
    const now = new Date();
    const ts = new Date(date);
    ts.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
    onAdd({
      weight: Math.round(n * 10) / 10,
      unit,
      note: note.trim() || undefined,
      timestamp: ts.getTime(),
    });
    setWeight("");
    setNote("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="ghost" size="icon" aria-label="Log weight">
            <Scale className="h-4 w-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log weigh-in</DialogTitle>
          <DialogDescription>
            {latest ? `Last: ${latest.weight} ${latest.unit}` : "Track your weight over time."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-[1fr_100px] gap-3">
            <div className="grid gap-1.5">
              <Label>Weight</Label>
              <Input
                autoFocus
                type="number"
                inputMode="decimal"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="0.0"
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Unit</Label>
              <Select value={unit} onValueChange={(v) => setUnit(v as "kg" | "lb")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kg">kg</SelectItem>
                  <SelectItem value="lb">lb</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Date</Label>
            <Popover open={dateOpen} onOpenChange={setDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="justify-start text-left font-normal"
                  type="button"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(date, "PPP")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => {
                    if (d) {
                      setDate(d);
                      setDateOpen(false);
                    }
                  }}
                  disabled={(d) => d > new Date()}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs">Note (optional)</Label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. morning, post-workout"
              maxLength={60}
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={submit}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


function AddEntryDialog({
  defaultTimestamp,
  trigger,
  onAdd,
  favorites,
}: {
  defaultTimestamp: number;
  trigger: ReactNode;
  onAdd: (e: Omit<FoodEntry, "id" | "timestamp"> & { timestamp?: number }) => void;
  favorites?: FoodEntry[];
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const reset = () => {
    setName("");
    setCalories("");
    setProtein("");
    setCarbs("");
    setFat("");
  };
  const applyFavorite = (f: FoodEntry) => {
    setName(f.name);
    setCalories(String(f.calories));
    setProtein(String(f.protein));
    setCarbs(String(f.carbs));
    setFat(String(f.fat));
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add entry</DialogTitle>
          <DialogDescription>
            {new Date(defaultTimestamp).toLocaleDateString(undefined, {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {favorites && favorites.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">From favourites</Label>
              <div className="flex flex-wrap gap-2">
                {favorites.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => applyFavorite(f)}
                    className="inline-flex items-center gap-1 rounded-full border bg-card px-2.5 py-1 text-xs hover:bg-accent transition-colors"
                    title={`${f.name} · ${f.calories} kcal`}
                  >
                    <Star className="h-3 w-3 text-yellow-500 fill-current" />
                    <span className="truncate max-w-[140px]">{f.name}</span>
                    <span className="tabular-nums text-muted-foreground">{f.calories}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-1">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label>Calories</Label>
              <Input type="number" inputMode="numeric" value={calories} onChange={(e) => setCalories(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Protein (g)</Label>
              <Input type="number" inputMode="numeric" value={protein} onChange={(e) => setProtein(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Carbs (g)</Label>
              <Input type="number" inputMode="numeric" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Fat (g)</Label>
              <Input type="number" inputMode="numeric" value={fat} onChange={(e) => setFat(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            onClick={() => {
              const trimmed = name.trim();
              if (!trimmed) {
                toast.error("Name required");
                return;
              }
              onAdd({
                name: trimmed,
                calories: Number(calories) || 0,
                protein: Number(protein) || 0,
                carbs: Number(carbs) || 0,
                fat: Number(fat) || 0,
                timestamp: defaultTimestamp,
              });
              setOpen(false);
            }}
          >
            Add
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FavoritesPanel({
  favorites,
  onAdd,
  onUpdate,
  onRemove,
}: {
  favorites: FoodEntry[];
  onAdd: (e: Omit<FoodEntry, "id" | "timestamp"> & { timestamp?: number }) => void;
  onUpdate: (id: string, patch: Partial<Omit<FoodEntry, "id">>) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <Card>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium">Saved meals</CardTitle>
        <span className="text-sm tabular-nums text-muted-foreground">
          {favorites.length} {favorites.length === 1 ? "item" : "items"}
        </span>
      </CardHeader>
      <CardContent className="pt-0">
        {favorites.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">No saved meals yet. Star an entry from Today or History to add it here.</p>
        ) : (
          <ul className="divide-y">
            {favorites.map((f) => (
              <li
                key={f.id}
                className="flex items-center justify-between py-2 text-sm gap-3"
              >
                <button
                  onClick={() => {
                    onAdd({
                      name: f.name,
                      calories: f.calories,
                      protein: f.protein,
                      carbs: f.carbs,
                      fat: f.fat,
                    });
                    toast.success(`Added ${f.name}`, { description: `+${f.calories} kcal` });
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="truncate font-medium">{f.name}</div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    P {f.protein}g · C {f.carbs}g · F {f.fat}g
                  </div>
                </button>
                <span className="tabular-nums shrink-0">{f.calories}</span>
                <EntryEdit
                  entry={f}
                  onSave={(patch) => {
                    onUpdate(f.id, patch);
                    toast.success("Saved meal updated");
                  }}
                />
                <button
                  onClick={() => {
                    onRemove(f.id);
                    toast("Removed from saved meals");
                  }}
                  className="text-muted-foreground hover:text-destructive shrink-0"
                  aria-label="Remove saved meal"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function HistoryPanel({
  entries,
  goals,
  favorites,
  onRemove,
  onUpdate,
  onFavorite,
  onAdd,
}: {
  entries: FoodEntry[];
  goals: Goals;
  favorites: FoodEntry[];
  onRemove: (id: string) => void;
  onUpdate: (id: string, patch: Partial<Omit<FoodEntry, "id">>) => void;
  onFavorite: (e: FoodEntry) => void;
  onAdd: (e: Omit<FoodEntry, "id" | "timestamp"> & { timestamp?: number }) => void;
}) {
  const grouped = useMemo(() => {
    const map = new Map<string, FoodEntry[]>();
    for (const e of entries) {
      const k = dayKey(e.timestamp);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(e);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [entries]);

  const addForDate = (dateStr: string) => {
    // Anchor at noon local to avoid TZ rollover
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0).getTime();
  };

  return (
    <div className="space-y-3">
      <Card>
        <CardContent className="flex items-center justify-between py-3">
          <div className="text-sm text-muted-foreground">Log a meal for a previous day</div>
          <AddEntryForPastDay onAdd={onAdd} favorites={favorites} />
        </CardContent>
      </Card>

      {grouped.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No entries yet. Log your first meal to get started.
          </CardContent>
        </Card>
      ) : (
        grouped.map(([k, items]) => {
          const total = items.reduce((a, e) => a + e.calories, 0);
          const d = new Date(items[0].timestamp);
          const diff = total - goals.calories;
          return (
            <Card key={k}>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium">
                  {d.toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </CardTitle>
                <div className="flex items-center gap-3">
                  <div className="text-sm tabular-nums">
                    {Math.round(total)} kcal{" "}
                    <span
                      className={
                        diff > 0 ? "text-destructive text-xs" : "text-muted-foreground text-xs"
                      }
                    >
                      ({diff > 0 ? "+" : ""}
                      {diff})
                    </span>
                  </div>
                  <AddEntryDialog
                    defaultTimestamp={addForDate(k)}
                    onAdd={onAdd}
                    favorites={favorites}
                    trigger={
                      <Button size="sm" variant="outline" className="h-7 gap-1">
                        <Plus className="h-3.5 w-3.5" /> Add
                      </Button>
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="divide-y">
                  {items.map((e) => (
                    <li key={e.id} className="flex items-center justify-between py-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{e.name}</div>
                        <div className="text-xs text-muted-foreground tabular-nums">
                          P {e.protein}g · C {e.carbs}g · F {e.fat}g
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {new Date(e.timestamp).toLocaleTimeString(undefined, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        <span className="tabular-nums">{e.calories}</span>
                        <EntryEdit entry={e} onSave={(patch) => onUpdate(e.id, patch)} />
                        <FavoriteButton entry={e} favorites={favorites} onAdd={() => onFavorite(e)} />
                        <button
                          onClick={() => onRemove(e.id)}
                          className="text-muted-foreground hover:text-destructive"
                          aria-label="Remove"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}

function AddEntryForPastDay({
  onAdd,
  favorites,
}: {
  onAdd: (e: Omit<FoodEntry, "id" | "timestamp"> & { timestamp?: number }) => void;
  favorites?: FoodEntry[];
}) {
  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const [date, setDate] = useState(todayStr);
  const ts = (() => {
    const [y, m, d] = date.split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0).getTime();
  })();
  return (
    <div className="flex items-center gap-2">
      <Input
        type="date"
        value={date}
        max={todayStr}
        onChange={(e) => setDate(e.target.value)}
        className="h-9 w-[150px]"
      />
      <AddEntryDialog
        defaultTimestamp={ts}
        onAdd={onAdd}
        favorites={favorites}
        trigger={
          <Button size="sm" className="gap-1">
            <Plus className="h-4 w-4" /> Add
          </Button>
        }
      />
    </div>
  );
}


function SettingsDialog({ goals, onSave }: { goals: Goals; onSave: (g: Goals) => void }) {
  const [open, setOpen] = useState(false);
  const [g, setG] = useState<Goals>(goals);

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setG(goals);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" className="h-10 w-10" aria-label="Settings">
          <SettingsIcon className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Goals</DialogTitle>
          <DialogDescription>Set your daily targets.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Objective</Label>
            <Select
              value={g.weightGoal}
              onValueChange={(v) => setG({ ...g, weightGoal: v as Goals["weightGoal"] })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lose">Lose weight</SelectItem>
                <SelectItem value="maintain">Maintain</SelectItem>
                <SelectItem value="gain">Gain weight</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Height (cm)</Label>
            <Input
              type="number"
              inputMode="numeric"
              placeholder="e.g. 175"
              value={g.heightCm ?? ""}
              onChange={(e) => {
                const val = e.target.value;
                setG({ ...g, heightCm: val ? Math.max(1, Math.round(Number(val))) : undefined });
              }}
            />
          </div>
          <div className="grid gap-1.5">
            <Label>Daily calories</Label>
            <Input
              type="number"
              value={g.calories}
              onChange={(e) => setG({ ...g, calories: Math.max(0, Number(e.target.value) || 0) })}
            />
          </div>
          <div className="flex items-center justify-between rounded-md border border-dashed px-3 py-2">
            <div className="text-xs text-muted-foreground">
              Suggested split for{" "}
              <span className="capitalize text-foreground">{g.weightGoal}</span>:{" "}
              <span className="tabular-nums">
                {recommendedMacros(g.calories, g.weightGoal).protein}P ·{" "}
                {recommendedMacros(g.calories, g.weightGoal).carbs}C ·{" "}
                {recommendedMacros(g.calories, g.weightGoal).fat}F
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const r = recommendedMacros(g.calories, g.weightGoal);
                setG({ ...g, ...r });
              }}
            >
              <Sparkles className="h-3.5 w-3.5" /> Use
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-1.5">
              <Label className="text-xs">Protein (g)</Label>
              <Input
                type="number"
                value={g.protein}
                onChange={(e) => setG({ ...g, protein: Math.max(0, Number(e.target.value) || 0) })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs">Carbs (g)</Label>
              <Input
                type="number"
                value={g.carbs}
                onChange={(e) => setG({ ...g, carbs: Math.max(0, Number(e.target.value) || 0) })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs">Fat (g)</Label>
              <Input
                type="number"
                value={g.fat}
                onChange={(e) => setG({ ...g, fat: Math.max(0, Number(e.target.value) || 0) })}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              onSave(g);
              toast.success("Goals saved");
              setOpen(false);
            }}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function downloadAllData(
  entries: FoodEntry[],
  goals: Goals,
  favorites: FoodEntry[],
  weights: WeightEntry[],
) {
  const now = new Date();
  const dateStr = now.toLocaleString();

  const lines: string[] = [];
  lines.push("Calorie Tracker — Data Export");
  lines.push(`Generated: ${dateStr}`);
  lines.push("");

  lines.push("=== GOALS ===");
  lines.push(`Daily calories: ${goals.calories}`);
  lines.push(`Protein: ${goals.protein}g`);
  lines.push(`Carbs: ${goals.carbs}g`);
  lines.push(`Fat: ${goals.fat}g`);
  lines.push(`Weight goal: ${goals.weightGoal}`);
  if (goals.heightCm) lines.push(`Height: ${goals.heightCm} cm`);
  lines.push("");

  lines.push("=== WEIGHT HISTORY ===");
  if (weights.length === 0) {
    lines.push("No weight entries logged.");
  } else {
    for (const w of weights) {
      const d = new Date(w.timestamp).toLocaleDateString();
      let line = `${d} — ${w.weight} ${w.unit}`;
      if (goals.heightCm) {
        const bmi = computeBMI(w.weight, w.unit, goals.heightCm);
        line += ` (BMI: ${bmi} — ${bmiCategory(bmi)})`;
      }
      if (w.note) line += ` — ${w.note}`;
      lines.push(line);
    }
  }
  lines.push("");

  lines.push("=== FOOD ENTRIES ===");
  if (entries.length === 0) {
    lines.push("No food entries logged.");
  } else {
    const byDay = new Map<string, FoodEntry[]>();
    for (const e of entries) {
      const dk = dayKey(e.timestamp);
      const arr = byDay.get(dk) || [];
      arr.push(e);
      byDay.set(dk, arr);
    }
    for (const dk of Array.from(byDay.keys()).sort()) {
      lines.push(`--- ${dk} ---`);
      const dayEntries = byDay.get(dk)!.sort((a, b) => b.timestamp - a.timestamp);
      for (const e of dayEntries) {
        const time = new Date(e.timestamp).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
        lines.push(`  ${time} — ${e.name}: ${e.calories} kcal (P: ${e.protein}g, C: ${e.carbs}g, F: ${e.fat}g)`);
      }
    }
  }
  lines.push("");

  lines.push("=== FAVORITES ===");
  if (favorites.length === 0) {
    lines.push("No favorites saved.");
  } else {
    for (const f of favorites) {
      lines.push(`  ${f.name}: ${f.calories} kcal (P: ${f.protein}g, C: ${f.carbs}g, F: ${f.fat}g)`);
    }
  }
  lines.push("");

  const content = lines.join("\n");
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `calorie-tracker-export-${now.toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
