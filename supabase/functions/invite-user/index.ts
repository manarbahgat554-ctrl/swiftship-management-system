import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  try {
    const {
      full_name,
      email,
      phone,
      role,
      avatar_url,
      created_by,
    } = await req.json();

    if (!email || !full_name) {
      return new Response(
        JSON.stringify({
          error: "Full name and email are required",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // ===========================
    // Invite User
    // ===========================

    const { data: inviteData, error: inviteError } =
      await supabase.auth.admin.inviteUserByEmail(email, {
        redirectTo:
  "https://swiftship-management-system.vercel.app/set-password",
      });

    if (inviteError) {
      console.error("Invite Error:", inviteError);

      return new Response(
        JSON.stringify({
          step: "invite",
          error: inviteError.message,
        }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    console.log("Auth User ID:", inviteData.user.id);

    // ===========================
    // Create Profile
    // ===========================

    const {
      data: profileData,
      error: dbError,
    } = await supabase
      .from("app_users")
      .insert({
        auth_id: inviteData.user.id,
        full_name,
        email,
        phone,
        role,
        avatar_url,
        invite_pending: true,
        is_active: true,
        created_by,
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database Error:", dbError);

      return new Response(
        JSON.stringify({
          step: "insert app_users",
          error: dbError.message,
          details: dbError,
        }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    console.log("Profile Created:", profileData);

    return new Response(
      JSON.stringify({
        success: true,
        auth_user: inviteData.user,
        profile: profileData,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );

  } catch (err) {
    console.error("Catch Error:", err);

    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : String(err),
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});