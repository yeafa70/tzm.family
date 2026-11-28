/**
 * 頭竹苗福利社｜Google 表單特約商店申請自動回傳 GA4 轉換追蹤 (Measurement Protocol)
 *
 * 使用步驟（只需設定一次，約 1 分鐘）：
 * 1. 開啟「特約商店申請／修改」Google 表單連結的「回應 Google 試算表」
 * 2. 點選上方選單「擴充功能」➔「Apps Script」
 * 3. 將本檔案內容貼上並儲存
 * 4. 點選左側「觸發條件（鬧鐘圖示）」➔「新增觸發條件」：
 *    - 選擇要執行的函式：onMerchantFormSubmit
 *    - 選取活動來源：來自試算表
 *    - 選取活動類型：提交表單時 (On form submit)
 *    - 儲存並完成授權
 *
 * 完成後，只要有店家成功送出 Google 表單，就會自動把 `merchant_form_submit`
 * （已於 GA4 設定為「重要事件／轉換」）即時寫入 GA4 報表！
 */

const GA4_MEASUREMENT_ID = 'G-5YNZ2NS7L2';
const GA4_API_SECRET = 'h_1eBFoISsSnNZoQL6tKmQ';

function onMerchantFormSubmit(e) {
  try {
    const namedValues = (e && e.namedValues) || {};
    const flatText = Object.values(namedValues).flat().join(' ');
    const isEditRequest = /修改|更新|已合作|已是特約/.test(flatText);

    // 嘗試擷取店名欄位（若表單題目含「店名」或「名稱」）
    let shopName = '';
    for (const [question, answers] of Object.entries(namedValues)) {
      if (/店名|商店名稱|店家名稱|品牌名稱/.test(question) && answers && answers[0]) {
        shopName = String(answers[0]).trim().slice(0, 80);
        break;
      }
    }

    const clientId = 'gform_' + Utilities.getUuid();
    const payload = {
      client_id: clientId,
      events: [
        {
          name: 'merchant_form_submit',
          params: {
            form_type: isEditRequest ? 'edit_request' : 'new_application',
            shop_name: shopName || '(Google表單送出)',
            source: 'google_form',
            engagement_time_msec: 100
          }
        }
      ]
    };

    const endpoint =
      'https://www.google-analytics.com/mp/collect?measurement_id=' +
      encodeURIComponent(GA4_MEASUREMENT_ID) +
      '&api_secret=' +
      encodeURIComponent(GA4_API_SECRET);

    UrlFetchApp.fetch(endpoint, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
  } catch (err) {
    console.error('GA4 merchant_form_submit 回傳失敗：', err);
  }
}
