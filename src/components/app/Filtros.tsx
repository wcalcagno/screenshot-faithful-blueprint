import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmtPeriodo, periodoDe, ultimosPeriodos } from "@/lib/calidad";
import type { Dominio } from "@/lib/data";

export function FiltroSub({ value, onChange, dominios, conMis = true }: { value: string; onChange: (v: string) => void; dominios: Dominio[]; conMis?: boolean }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">Subdominio</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
        <SelectContent>
          {conMis && <SelectItem value="mis">Mis subdominios</SelectItem>}
          <SelectItem value="todos">Todos (consolidado)</SelectItem>
          {dominios.map((d) => (
            <SelectItem key={d.id} value={d.id}>{d.subdominio}{d.prioritario ? " ★" : ""}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function FiltroMes({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const meses = ultimosPeriodos(periodoDe(new Date()), 24).reverse();
  return (
    <div className="space-y-1">
      <Label className="text-xs">Mes</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
        <SelectContent>
          {meses.map((m) => <SelectItem key={m} value={m}>{fmtPeriodo(m, true)}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
