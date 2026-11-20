import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Ingresar — Tablero de Calidad de Datos" },
      { name: "description", content: "Acceso al Tablero de Calidad de Datos de Hogar de Cristo." },
      { property: "og:title", content: "Ingresar — Tablero de Calidad de Datos" },
      { property: "og:description", content: "Acceso al Tablero de Calidad de Datos de Hogar de Cristo." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [modo, setModo] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [nombre, setNombre] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    if (modo === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
      setCargando(false);
      if (error) { toast.error("Correo o contraseña incorrectos."); return; }
      navigate({ to: "/scorecard" });
    } else {
      const { error } = await supabase.auth.signUp({
        email, password: pass,
        options: { emailRedirectTo: window.location.origin, data: { nombre } },
      });
      setCargando(false);
      if (error) { toast.error(error.message); return; }
      toast.success("Revisa tu correo para confirmar la cuenta.");
      setModo("in");
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <form onSubmit={enviar} className="w-full max-w-sm space-y-4 rounded-xl border bg-card p-8 shadow-sm">
        <div className="space-y-1 text-center">
          <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-lg bg-primary font-bold text-primary-foreground">HC</div>
          <h1 className="text-xl font-bold text-foreground">Tablero de Calidad de Datos</h1>
          <p className="text-sm text-muted-foreground">Hogar de Cristo · Gobierno de Datos</p>
        </div>
        {modo === "up" && (
          <div className="space-y-1"><Label htmlFor="n">Nombre</Label><Input id="n" value={nombre} onChange={(e) => setNombre(e.target.value)} required /></div>
        )}
        <div className="space-y-1"><Label htmlFor="e">Correo</Label><Input id="e" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div className="space-y-1"><Label htmlFor="p">Contraseña</Label><Input id="p" type="password" minLength={6} value={pass} onChange={(e) => setPass(e.target.value)} required /></div>
        <Button type="submit" className="w-full" disabled={cargando}>{modo === "in" ? "Ingresar" : "Crear cuenta"}</Button>
        <button type="button" className="w-full text-sm text-primary hover:underline" onClick={() => setModo(modo === "in" ? "up" : "in")}>
          {modo === "in" ? "¿No tienes cuenta? Regístrate" : "¿Ya tienes cuenta? Ingresa"}
        </button>
      </form>
    </div>
  );
}
