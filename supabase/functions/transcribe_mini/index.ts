Deno.serve(async (req) => {
    try {
        const r = await fetch("https://api.openai.com/v1/realtime/transcription_sessions", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${Deno.env.get("OPENAI_API_KEY")}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                input_audio_transcription: {
                    model: "gpt-4o-mini-transcribe",
                    language: "en",
                    prompt: "",
                },
                turn_detection: {
                    type: "server_vad",
                    threshold: 0.5,
                    prefix_padding_ms: 300,
                    silence_duration_ms: 200
                },
            }),
        });

        // Check if the OpenAI API response was successful
        if (!r.ok) {
            // Try to extract error details from response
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
                    error: "Failed to create session",
                    details: errorDetails,
                    status: r.status
                }),
                {
                    status: r.status,
                    headers: { "Content-Type": "application/json" },
                }
            );
        }

        // Log successful response
        const responseData = await r.json();
        console.log("OpenAI API response:", responseData);
        
        return new Response(JSON.stringify(responseData), {
            status: 200,
            headers: { "Content-Type": "application/json" },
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
                headers: { "Content-Type": "application/json" },
            }
        );
    }
});
