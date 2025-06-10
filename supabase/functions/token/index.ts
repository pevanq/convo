import { corsHeaders } from "../_shared/cors.ts";

// Server-side API route to return an ephemeral realtime session token
Deno.serve(async (req) => {
  // This is needed if you're planning to invoke your function from a browser.
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // [Optional] Validate user is authenticated / paying user etc.
    const r = await fetch("https://api.openai.com/v1/realtime/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("OPENAI_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-realtime-preview-2025-06-03",
        voice: "shimmer",
        instructions: "Be a helpful realtime translator. Strict to follow the instructions.",
      }),
    });

    // Check if the OpenAI API response was successful
    if (!r.ok) {
      // Try to extract error details from response
      let errorDetails;
      try {
        errorDetails = await r.json();
      } catch {
        errorDetails = { message: "Failed to parse error response" };
      }
      
      console.error(`OpenAI API error: ${r.status}`, errorDetails);
      
      return new Response(
        JSON.stringify({
          error: "Failed to create session",
          details: errorDetails,
          status: r.status
        }),
        {
          status: r.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(r.body, {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    // Handle any unexpected errors
    console.error("Unexpected error:", error);
    
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        message: error.message || "An unexpected error occurred",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/token' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json'

*/
