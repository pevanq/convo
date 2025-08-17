import { createClient } from 'npm:@supabase/supabase-js@2'

Deno.serve(async (req) => {
    try {
        const { session_id, transcript, sourceLanguage, targetLanguage } = await req.json();

        if (!session_id || !transcript || !sourceLanguage || !targetLanguage) {
            return new Response(
                JSON.stringify({
                    error: "Missing required fields: session_id, transcript, sourceLanguage, targetLanguage"
                }),
                {
                    status: 400,
                    headers: { "Content-Type": "application/json" },
                }
            );
        }

        // Create Supabase client with service role for auth
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_ANON_KEY') ?? '',
            {
                global: {
                    headers: { Authorization: req.headers.get('Authorization') ?? '' },
                },
            }
        );

        // Get the authenticated user
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            console.error("Authentication error:", authError);
            return new Response(
                JSON.stringify({
                    error: "Authentication required",
                    details: authError?.message || "User not authenticated"
                }),
                {
                    status: 401,
                    headers: { "Content-Type": "application/json" },
                }
            );
        }

        const r = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${Deno.env.get("OPENAI_API_KEY")}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "gpt-4.1-mini",
                messages: [
                    {
                        role: "system",
                        content: `You are a translator. Translate the provided text from ${sourceLanguage} to ${targetLanguage}. If you detect chinese language, your output should be traditional Chinese!`
                    },
                    {
                        role: "user",
                        content: transcript
                    }
                ],
                max_tokens: 1000,
                temperature: 0.1
            }),
        });

        if (!r.ok) {
            let errorDetails;
            try {
                errorDetails = await r.json();
                console.log("OpenAI API error details:", errorDetails);
            } catch {
                errorDetails = { message: "Failed to parse error response" };
            }
            
            console.error(`OpenAI API error: ${r.status}`, errorDetails);
            
            return new Response(
                JSON.stringify({
                    error: "Translation failed",
                    details: errorDetails,
                    status: r.status
                }),
                {
                    status: r.status,
                    headers: { "Content-Type": "application/json" },
                }
            );
        }

        const responseData = await r.json();
        console.log("OpenAI response:", responseData);
        const translatedText = responseData.choices[0]?.message?.content || "";

        // Insert translation response into database with authenticated user_id
        const { error: dbError } = await supabase
            .from('translation_server_response')
            .insert({
                user_id: user.id,  // Include the authenticated user's ID
                session_id: session_id,
                input_tokens: responseData.usage?.prompt_tokens || null,
                output_tokens: responseData.usage?.completion_tokens || null,
                total_tokens: responseData.usage?.total_tokens || null,
                translation_text: translatedText
            });

        if (dbError) {
            console.error("Database insert error:", dbError);
            return new Response(
                JSON.stringify({
                    error: "Failed to save translation",
                    details: dbError.message
                }),
                {
                    status: 500,
                    headers: { "Content-Type": "application/json" },
                }
            );
        }

        return new Response(JSON.stringify({
                translatedText,
        }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        console.error("Unexpected error:", error);
        
        return new Response(
            JSON.stringify({
                error: "Internal server error",
                message: error instanceof Error ? error.message : "An unexpected error occurred",
            }),
            {
                status: 500,
                headers: { "Content-Type": "application/json" },
            }
        );
    }
});
