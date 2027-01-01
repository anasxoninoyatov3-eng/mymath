import { useSearchParams } from 'react-router-dom';
import { InteractivePracticeBoard } from '@/components/InteractivePracticeBoard';
import { ReviewBoard } from '@/components/ReviewBoard';

export function PracticePage() {
  const [params] = useSearchParams();
  return (
    <div className="mx-auto max-w-[1500px] p-3 sm:p-4">
      {params.has('review') ? <ReviewBoard /> : <InteractivePracticeBoard />}
    </div>
  );
}
