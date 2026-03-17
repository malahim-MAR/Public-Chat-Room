import { useEffect, useRef, useState } from 'react';
import DailyIframe from '@daily-co/daily-js';

export function useVideoCall(roomUrl, callType) {
  const callRef = useRef(null);
  const [callFrame, setCallFrame] = useState(null);
  const [participants, setParticipants] = useState({});

  useEffect(() => {
    if (!roomUrl || !callRef.current) return;

    const frame = DailyIframe.createFrame(callRef.current, {
      iframeStyle: {
        width: '100%',
        height: '100%',
        border: 'none',
        borderRadius: '12px'
      },
      showLeaveButton: false,
      showFullscreenButton: false,
    });

    frame.join({ url: roomUrl, startVideoOff: callType === 'voice' });
    setCallFrame(frame);

    frame.on('participant-updated', () => {
      setParticipants(frame.participants());
    });

    return () => {
      frame.destroy();
    };
  }, [roomUrl, callType]);

  return { callRef, callFrame, participants };
}
