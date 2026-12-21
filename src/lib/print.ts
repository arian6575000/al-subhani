import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export const printHtml = (html: string) => Print.printAsync({ html });

export async function sharePdf(html: string, dialogTitle: string) {
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) throw new Error('shareFailed');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle, UTI: 'com.adobe.pdf' });
}
