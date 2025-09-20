import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

Deno.serve(async (req) => {
  try {
    const { action, ...data } = await req.json();
    
    // Get user from auth header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Authorization required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Verify user token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid authorization' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    switch (action) {
      case 'start_session':
        const { data: sessionData, error: sessionError } = await supabase
          .from('transcription_sessions')
          .insert({
            user_id: user.id,
            start_time: new Date().toISOString(),
            source_language: data.sourceLanguage,
            target_language: data.targetLanguage,
          })
          .select('id')
          .single();

        if (sessionError) throw sessionError;
        
        return new Response(JSON.stringify({ sessionId: sessionData.id }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });

      case 'end_session':
        const { data: session, error: fetchError } = await supabase
          .from('transcription_sessions')
          .select('start_time')
          .eq('id', data.sessionId)
          .single();

        if (fetchError) throw fetchError;

        const startTime = new Date(session.start_time);
        const endTime = new Date();
        const duration = (endTime.getTime() - startTime.getTime()) / 1000;

        const { error: updateError } = await supabase
          .from('transcription_sessions')
          .update({
            end_time: endTime.toISOString(),
            duration: `${Math.round(duration)} seconds`,
            session_all_text: data.fullTranscript
          })
          .eq('id', data.sessionId);

        if (updateError) throw updateError;

        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });

      case 'save_transcription':
        const { error: transcriptionError } = await supabase
          .from('transcription_server_responses')
          .insert({
            user_id: user.id,
            session_id: data.sessionId,
            input_tokens: data.usage.input_tokens,
            output_tokens: data.usage.output_tokens,
            total_tokens: data.usage.total_tokens,
            transcription_text: data.transcript
          });
        
        if (transcriptionError) throw transcriptionError;

        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });

      default:
        return new Response(JSON.stringify({ error: 'Invalid action' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
    }
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ 
      error: 'Internal server error',
      message: error.message 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});