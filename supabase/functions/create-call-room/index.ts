import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { sessionId } = await req.json()

    const apiKey = Deno.env.get('DAILY_API_KEY')
    if (!apiKey) {
      throw new Error('DAILY_API_KEY is not set')
    }

    const response = await fetch('https://api.daily.co/v1/rooms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        name: `meet-${sessionId}-${Math.random().toString(36).substring(7)}`, // Ensure unique room name
        properties: {
          max_participants: 2,
          enable_chat: false,
          enable_screenshare: false,
          exp: Math.floor(Date.now() / 1000) + 700 // expires in ~11 min
        }
      })
    })

    const room = await response.json()

    if (!response.ok) {
      console.error('Daily API Error:', room);
      throw new Error(`Daily API error: ${room.error || 'Unknown error'}`)
    }

    return new Response(JSON.stringify({ url: room.url }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400
    })
  }
})
