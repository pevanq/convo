Deno.serve(async (req) => {
    try {
        const { transcript, sourceLanguage, targetLanguage } = await req.json();

        if (!transcript || !sourceLanguage || !targetLanguage) {
            return new Response(
                JSON.stringify({
                    error: "Missing required fields: transcript, sourceLanguage, targetLanguage"
                }),
                {
                    status: 400,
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
                        content: `You are a professional translator. Translate the following text from ${sourceLanguage} to ${targetLanguage}. Only return the translated text, no explanations or additional content. If you detect chinese language, your output should be traditional Chinese!`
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
        console.log("Translation response:", responseData);
        const translatedText = responseData.choices[0]?.message?.content || "";
        
        return new Response(JSON.stringify({ 
            translatedText,
            originalText: transcript,
            sourceLanguage,
            targetLanguage
        }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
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
