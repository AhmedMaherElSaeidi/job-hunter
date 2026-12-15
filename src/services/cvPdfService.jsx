import { pdf } from '@react-pdf/renderer';
import CvPdfDocument from '../components/CurriculumVitae/CvPdfDocument/CvPdfDocument';

export const buildCvBlob = (cv) => pdf(<CvPdfDocument cv={cv} />).toBlob();

export const getCvFileName = (cv) => {
  const name = cv.profile.fullName
    .trim()
    .replace(/[^\p{L}\p{N} ._-]/gu, '')
    .trim();
  return `${name || 'My'} - CV.pdf`;
};

export const downloadCvPdf = async (cv) => {
  const blob = await buildCvBlob(cv);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = getCvFileName(cv);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
