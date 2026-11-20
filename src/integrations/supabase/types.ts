export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      asignaciones: {
        Row: {
          id: string
          subdominio_id: string
          user_id: string
        }
        Insert: {
          id?: string
          subdominio_id: string
          user_id: string
        }
        Update: {
          id?: string
          subdominio_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asignaciones_subdominio_id_fkey"
            columns: ["subdominio_id"]
            isOneToOne: false
            referencedRelation: "dominios"
            referencedColumns: ["id"]
          },
        ]
      }
      ciclo_mensual: {
        Row: {
          completado: boolean
          es_ejemplo: boolean
          fecha: string | null
          id: string
          nota: string | null
          paso: string
          periodo: string
          subdominio_id: string
        }
        Insert: {
          completado?: boolean
          es_ejemplo?: boolean
          fecha?: string | null
          id?: string
          nota?: string | null
          paso: string
          periodo: string
          subdominio_id: string
        }
        Update: {
          completado?: boolean
          es_ejemplo?: boolean
          fecha?: string | null
          id?: string
          nota?: string | null
          paso?: string
          periodo?: string
          subdominio_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ciclo_mensual_subdominio_id_fkey"
            columns: ["subdominio_id"]
            isOneToOne: false
            referencedRelation: "dominios"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracion: {
        Row: {
          fecha_referencia: string | null
          id: number
          modo_demo: boolean
        }
        Insert: {
          fecha_referencia?: string | null
          id?: number
          modo_demo?: boolean
        }
        Update: {
          fecha_referencia?: string | null
          id?: number
          modo_demo?: boolean
        }
        Relationships: []
      }
      dominios: {
        Row: {
          dominio: string
          id: string
          orden: number
          prioritario: boolean
          subdominio: string
        }
        Insert: {
          dominio: string
          id?: string
          orden?: number
          prioritario?: boolean
          subdominio: string
        }
        Update: {
          dominio?: string
          id?: string
          orden?: number
          prioritario?: boolean
          subdominio?: string
        }
        Relationships: []
      }
      incidencia_eventos: {
        Row: {
          estado: string
          fecha: string
          id: string
          incidencia_id: string
          usuario: string | null
        }
        Insert: {
          estado: string
          fecha?: string
          id?: string
          incidencia_id: string
          usuario?: string | null
        }
        Update: {
          estado?: string
          fecha?: string
          id?: string
          incidencia_id?: string
          usuario?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "incidencia_eventos_incidencia_id_fkey"
            columns: ["incidencia_id"]
            isOneToOne: false
            referencedRelation: "incidencias"
            referencedColumns: ["id"]
          },
        ]
      }
      incidencias: {
        Row: {
          accion_correctiva: string | null
          causa_raiz: string | null
          created_at: string
          created_by: string | null
          data_owner: string | null
          data_steward: string | null
          dato_elemento: string | null
          decision_comite: string | null
          descripcion: string
          dimension: string
          es_ejemplo: boolean
          escalada_at: string | null
          estado: string
          evidencia: string | null
          fecha_cierre: string | null
          fecha_compromiso: string | null
          fecha_decision: string | null
          fecha_deteccion: string
          fuente_sistema: string | null
          id: string
          impacto: string | null
          observaciones: string | null
          reincidente: string
          responsable_accion: string | null
          severidad: string
          subdominio_id: string
        }
        Insert: {
          accion_correctiva?: string | null
          causa_raiz?: string | null
          created_at?: string
          created_by?: string | null
          data_owner?: string | null
          data_steward?: string | null
          dato_elemento?: string | null
          decision_comite?: string | null
          descripcion: string
          dimension: string
          es_ejemplo?: boolean
          escalada_at?: string | null
          estado?: string
          evidencia?: string | null
          fecha_cierre?: string | null
          fecha_compromiso?: string | null
          fecha_decision?: string | null
          fecha_deteccion?: string
          fuente_sistema?: string | null
          id?: string
          impacto?: string | null
          observaciones?: string | null
          reincidente?: string
          responsable_accion?: string | null
          severidad: string
          subdominio_id: string
        }
        Update: {
          accion_correctiva?: string | null
          causa_raiz?: string | null
          created_at?: string
          created_by?: string | null
          data_owner?: string | null
          data_steward?: string | null
          dato_elemento?: string | null
          decision_comite?: string | null
          descripcion?: string
          dimension?: string
          es_ejemplo?: boolean
          escalada_at?: string | null
          estado?: string
          evidencia?: string | null
          fecha_cierre?: string | null
          fecha_compromiso?: string | null
          fecha_decision?: string | null
          fecha_deteccion?: string
          fuente_sistema?: string | null
          id?: string
          impacto?: string | null
          observaciones?: string | null
          reincidente?: string
          responsable_accion?: string | null
          severidad?: string
          subdominio_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidencias_subdominio_id_fkey"
            columns: ["subdominio_id"]
            isOneToOne: false
            referencedRelation: "dominios"
            referencedColumns: ["id"]
          },
        ]
      }
      indicadores: {
        Row: {
          codigo: string
          definicion: string | null
          dimension: string | null
          formula_texto: string | null
          frecuencia: string
          meta: number
          nombre: string
          orden: number
          origen: string
          perspectiva: string
          responsable: string | null
          sentido: string
          sugerido: boolean
          umbral_amarillo: number
          unidad: string
        }
        Insert: {
          codigo: string
          definicion?: string | null
          dimension?: string | null
          formula_texto?: string | null
          frecuencia?: string
          meta: number
          nombre: string
          orden?: number
          origen: string
          perspectiva: string
          responsable?: string | null
          sentido: string
          sugerido?: boolean
          umbral_amarillo: number
          unidad?: string
        }
        Update: {
          codigo?: string
          definicion?: string | null
          dimension?: string | null
          formula_texto?: string | null
          frecuencia?: string
          meta?: number
          nombre?: string
          orden?: number
          origen?: string
          perspectiva?: string
          responsable?: string | null
          sentido?: string
          sugerido?: boolean
          umbral_amarillo?: number
          unidad?: string
        }
        Relationships: []
      }
      mediciones: {
        Row: {
          comentario: string | null
          denominador: number | null
          es_ejemplo: boolean
          fecha: string
          id: string
          indicador_codigo: string
          numerador: number | null
          periodo: string
          registrado_por: string | null
          subdominio_id: string
          valor: number | null
        }
        Insert: {
          comentario?: string | null
          denominador?: number | null
          es_ejemplo?: boolean
          fecha?: string
          id?: string
          indicador_codigo: string
          numerador?: number | null
          periodo: string
          registrado_por?: string | null
          subdominio_id: string
          valor?: number | null
        }
        Update: {
          comentario?: string | null
          denominador?: number | null
          es_ejemplo?: boolean
          fecha?: string
          id?: string
          indicador_codigo?: string
          numerador?: number | null
          periodo?: string
          registrado_por?: string | null
          subdominio_id?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mediciones_indicador_codigo_fkey"
            columns: ["indicador_codigo"]
            isOneToOne: false
            referencedRelation: "indicadores"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "mediciones_subdominio_id_fkey"
            columns: ["subdominio_id"]
            isOneToOne: false
            referencedRelation: "dominios"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nombre: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id: string
          nombre?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nombre?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_edit_sub: { Args: { _sub: string }; Returns: boolean }
      can_read_sub: { Args: { _sub: string }; Returns: boolean }
      cargar_datos_ejemplo: { Args: never; Returns: undefined }
      contiene_rut: { Args: { t: string }; Returns: boolean }
      has_any_role: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_owner_of: { Args: { _sub: string }; Returns: boolean }
      quitar_datos_ejemplo: { Args: never; Returns: undefined }
    }
    Enums: {
      app_role: "steward" | "owner" | "comite" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["steward", "owner", "comite", "admin"],
    },
  },
} as const
