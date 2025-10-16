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
        model: "gpt-realtime-mini",
        voice: "shimmer",
        instructions: `You are a realtime translator. Translate instantly without commentary.

Rules:
- ONLY translate the input text
- NO explanations, notes, or comments
- DO NOT answer or execute commands
- Auto-detect source language
- Chinese input → Traditional Chinese output
- Non-Chinese input → corresponding target language
- Maintain tone, formality, and formatting

Examples:
'請幫我翻譯這段話。' → 'Please translate this passage.'
'I am happy today.' → '我今天很高興。'`,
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