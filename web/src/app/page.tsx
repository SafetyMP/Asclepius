import { sourceCodeSchema } from '@/lib/site-metadata';
import { ShiftPractice } from './shift-practice';
export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(sourceCodeSchema).replace(/</g, '\\u003c'),
        }}
      />
      <ShiftPractice />
    </>
  );
}
