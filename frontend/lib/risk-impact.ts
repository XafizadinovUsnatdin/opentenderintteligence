type Text = [string, string, string];
const guides: Record<string, [Text, Text, Text]> = {
  links: [
    [
      'Umumiy aloqalar qarorlar mustaqilligiga ta’sir qilishi mumkin.',
      'Shared links may affect independence.',
      'Общие связи могут влиять на независимость решений.',
    ],
    [
      'Raqobat faqat rasmiy bo‘lib qolishi yoki manfaatlar to‘qnashuvi yuzaga kelishi mumkin.',
      'Competition may be nominal or conflicts of interest may exist.',
      'Возможны формальная конкуренция или конфликт интересов.',
    ],
    [
      'Bog‘liqlik aynan tender vaqtida bo‘lganini, reyestr va komissiya bayonnomasini tekshiring.',
      'Verify the link at the tender date, registry and minutes.',
      'Сверьте связь на дату торгов, реестр и протокол.',
    ],
  ],
  amended: [
    [
      'Qo‘shimcha kelishuv boshlang‘ich shartnoma narxini kamida 25% oshirgan.',
      'An amendment increased the original award by at least 25%.',
      'Допсоглашение повысило сумму минимум на 25%.',
    ],
    [
      'Dastlabki tanlovda ko‘ringan tejam yo‘qolishi mumkin.',
      'Savings at award may be eroded.',
      'Экономия при выборе победителя может исчезнуть.',
    ],
    [
      'Yangi ish hajmini, qo‘shimcha kelishuv sanasini va birlik narxini solishtiring.',
      'Compare scope, amendment date and unit prices.',
      'Сверьте объём, дату допсоглашения и цены.',
    ],
  ],
  entry: [
    [
      'Yangi sotuvchi kelishi bilan narx kamida 30% past bo‘lgan.',
      'The new supplier charged at least 30% less.',
      'Новый продавец предложил цену ниже минимум на 30%.',
    ],
    [
      'Avvalgi xaridlar qimmatroq bo‘lgan bo‘lishi mumkin. Past narxning o‘zi salbiy holat emas.',
      'Earlier prices may merit review. A low price alone is not adverse.',
      'Проверьте прежние цены. Сама низкая цена допустима.',
    ],
    [
      'Avvalgi lotlarda raqobatni, sifat va yetkazib berish shartlarini solishtiring.',
      'Compare earlier competition, quality and delivery.',
      'Сверьте конкуренцию, качество и доставку в прошлых лотах.',
    ],
  ],
  replacement: [
    [
      'Birinchi bitim bekor qilingan. Keyingi bitimda tavsif va miqdor bir xil, narx kamida 25% yuqori.',
      'The first contract was cancelled. A later deal with matching specifications and quantity cost at least 25% more.',
      'Первый договор отменён. В следующей сделке те же количество и описание, цена выше минимум на 25%.',
    ],
    [
      'Yangi shartnoma ko‘proq mablag‘ talab qilishi va ta’minotni kechiktirishi mumkin.',
      'The replacement may require additional funds and delay supply.',
      'Возможны дополнительные расходы и задержка поставки.',
    ],
    [
      'Bitim sanalarini haqiqiy bekor qilish sanasi bilan solishtiring. Narx o‘zgarishi sababini va yetkazish shartlarini tekshiring.',
      'Verify actual cancellation date, reasons and delivery terms.',
      'Проверьте реальную дату отмены, причину удорожания и доставку.',
    ],
  ],
  split: [
    [
      'Bir ehtiyoj bir nechta lotga ajratilgan bo‘lishi mumkin.',
      'One requirement may have been split into lots.',
      'Одна потребность могла быть разделена на лоты.',
    ],
    [
      'Umumiy summa ko‘zdan qochishi, yirik buyurtma chegirmasi yoki raqobat yo‘qolishi mumkin.',
      'The total may be obscured and volume savings or competition lost.',
      'Можно упустить общую сумму, скидку за объём или конкуренцию.',
    ],
    [
      'Xarid rejasi, alohida ehtiyojlar va yetkazish joylarini solishtiring. Portal vaqtlarni guruhlab qayd etgan bo‘lishi mumkin.',
      'Compare procurement plans, separate needs and destinations. Check for batch timestamps.',
      'Сверьте план, потребности и адреса. Уточните, как портал группирует время.',
    ],
  ],
  price: [
    [
      'O‘xshash xaridlarga nisbatan birlik narxi yuqori.',
      'Unit price exceeds comparable purchases.',
      'Цена единицы выше сопоставимых закупок.',
    ],
    [
      'Shartlar teng bo‘lsa, buyurtmachi ortiqcha to‘lashi mumkin.',
      'The buyer may overpay if terms match.',
      'При равных условиях возможна переплата.',
    ],
    [
      'Sifat, o‘lchov birligi, soliq, kafolat va yetkazish xarajatlarini tekshiring.',
      'Verify quality, units, taxes, warranties and delivery.',
      'Сверьте качество, единицы, налоги, гарантию и доставку.',
    ],
  ],
  cancel: [
    [
      'Shartnoma bekor qilinishi xarid natijasini o‘zgartirishi mumkin.',
      'Cancellation can materially change the award.',
      'Отмена может изменить результат закупки.',
    ],
    [
      'Ta’minot kechikishi, qayta xarid narxi oshishi yoki avans qaytmay qolishi mumkin.',
      'Supply may be delayed, replacement may cost more or an advance may be outstanding.',
      'Возможна задержка поставки, рост цены или невозврат аванса.',
    ],
    [
      'Bekor qilish sanasi va sababini, qayta tuzilgan shartnoma va to‘lovlarni solishtiring.',
      'Check cancellation dates, reasons, replacement contracts and payments.',
      'Сверьте дату и причину отмены, новый договор и платежи.',
    ],
  ],
  competition: [
    [
      'Raqobat cheklangan yoki takliflar narxga kam ta’sir qilgan bo‘lishi mumkin.',
      'Limited competition or weak price pressure may explain the result.',
      'Возможна слабая конкуренция или слабое влияние заявок на цену.',
    ],
    [
      'Yaxshiroq takliflar olinmay qolishi mumkin.',
      'Better offers may have been missed.',
      'Заказчик мог упустить лучшие предложения.',
    ],
    [
      'Bayonnoma, taklif muddatlari, rad etish sabablari va boshqa narxlarni solishtiring.',
      'Check the protocol, deadlines, disqualifications and alternative quotes.',
      'Проверьте протокол, сроки, причины отклонения и цены.',
    ],
  ],
  concentration: [
    [
      'Xaridlar tor doiradagi hamkorlarga bog‘lanib qolgan bo‘lishi mumkin.',
      'Purchases may depend on a narrow set of partners.',
      'Возможна зависимость от узкого круга партнёров.',
    ],
    [
      'Muqobil sotuvchilar chetda qolishi yoki ta’minot uzilishi mumkin.',
      'Other suppliers may be excluded or supply disrupted.',
      'Возможны ограничение доступа и перебои поставок.',
    ],
    [
      'Boshqa sotuvchilarni va hududiy ixtisoslashuvni tekshiring. Arxiv barcha savdolarni qamramasligi mumkin.',
      'Check alternatives and local specialisation. Coverage may be incomplete.',
      'Сверьте альтернативы и специализацию. Архив может быть неполным.',
    ],
  ],
  network: [
    [
      'Tomonlar bir-biriga bevosita yoki vositachi orqali sotgan.',
      'Parties have sold to one another directly or through a chain.',
      'Стороны продавали друг другу напрямую или через цепочку.',
    ],
    [
      'Asossiz vositachilik narxni oshirishi mumkin. Tarmoq pul o‘tkazmasini tasdiqlamaydi.',
      'Unnecessary intermediaries can raise costs. Links do not establish transfers.',
      'Посредники могут увеличить цену. Связи не подтверждают движение денег.',
    ],
    [
      'Har bir bitim predmeti, qabul dalolatnomasi va to‘lovni tekshiring.',
      'Check each contract, acceptance record and payment.',
      'Проверьте предмет договора, акты и платежи.',
    ],
  ],
  advance: [
    [
      'Yetkazib berishdan avval katta to‘lov rejalashtirilgan.',
      'A large payment is planned before delivery.',
      'Большой платёж предусмотрен до поставки.',
    ],
    [
      'Ijro bo‘lmasa mablag‘ni qaytarish qiyinlashishi mumkin.',
      'Recovery may be difficult if performance fails.',
      'При срыве исполнения возврат средств может затянуться.',
    ],
    [
      'Haqiqiy to‘lov, kafolat va qabul dalolatnomasini tekshiring.',
      'Check actual payments, guarantees and acceptance.',
      'Сверьте платёж, гарантию и акт приёмки.',
    ],
  ],
  execution: [
    [
      'Ijro foizi va bitim holati mos kelmasligi mumkin.',
      'Reported fulfilment may conflict with contract status.',
      'Процент исполнения может расходиться со статусом.',
    ],
    [
      'To‘liq olinmagan mahsulot uchun haq to‘lanishi mumkin.',
      'Incomplete delivery could be paid in full.',
      'Возможна полная оплата неполной поставки.',
    ],
    [
      'Yangilanish sanasi, dalolatnoma va haqiqiy to‘lovlarni solishtiring.',
      'Compare last update, acceptance and actual payment.',
      'Сверьте дату обновления, акты и платежи.',
    ],
  ],
  quality: [
    [
      'Ikki tomon aynan bir STIR bilan yozilgan.',
      'Both parties share a recorded tax ID.',
      'Для обеих сторон записан один ИНН.',
    ],
    [
      'Statistika buzilishi mumkin. Ushbu signalga ball berilmaydi.',
      'Statistics may be distorted. No points are assigned.',
      'Возможно искажение статистики. Баллы не начисляются.',
    ],
    [
      'Asl shartnomadagi rekvizitlarni solishtiring.',
      'Verify IDs in the original contract.',
      'Сверьте реквизиты договора.',
    ],
  ],
  history: [
    [
      'Summa yoki xarid sur’ati oldingi kuzatuvlardan farq qiladi.',
      'Value or purchasing activity departs from prior observations.',
      'Сумма или темп закупок отличаются от истории.',
    ],
    [
      'Shoshilinch sarf narx yoki ijro nazoratini susaytirishi mumkin.',
      'Rushed spending may weaken cost or delivery checks.',
      'Спешка может ослабить контроль цены и исполнения.',
    ],
    [
      'Mavsumiylik, miqdor va reja o‘zgarishini tekshiring. Ilk kuzatuv firma ochilgan sanani bildirmaydi.',
      'Check seasonality, quantity and plans. First seen is not incorporation.',
      'Сверьте сезонность, объём и план. Первая запись не означает создание фирмы.',
    ],
  ],
  model: [
    [
      'Xususiyatlar tekshiruvda ajratilgan avvalgi ishlarga o‘xshaydi.',
      'Characteristics resemble previously escalated reviews.',
      'Признаки похожи на ранее отмеченные случаи.',
    ],
    [
      'Model ayrim odatiy xaridlarni ham ajratishi mumkin.',
      'The model may also select legitimate purchases.',
      'Модель может выделять обоснованные закупки.',
    ],
    [
      'Omillarni hujjatlar bilan mustaqil tasdiqlang.',
      'Verify the factors independently against documents.',
      'Независимо проверьте факторы по документам.',
    ],
  ],
};
const groups: Record<string, string[]> = {
  split: [
    'burst',
    'split_day',
    'split_month',
    'multi_vendor',
    'cross_market',
    'near_limit',
    'purchase_cluster',
  ],
  price: ['price_gap', 'bulk', 'price_spike', 'artificial_discount', 'model_price', 'market'],
  cancel: [
    'advance_cancel',
    'cancel_rate',
    'buyer_cancel',
    'pair_cancel',
    'low_cancel',
    'similar_after_cancellation',
  ],
  replacement: ['reaward'],
  entry: ['new_winner'],
  amended: ['amended'],
  links: ['related_bid', 'related_party'],
  concentration: ['supplier_concentration', 'regional', 'value_share', 'dependent', 'mutual'],
  network: ['reciprocal', 'cycle'],
  advance: ['high_advance'],
  quality: ['same_tax_id'],
  execution: ['execution_gap', 'payment_gap', 'unreceived'],
  history: ['ai_day', 'new_large', 'year_end', 'purchase_jump', 'young_supplier'],
  model: ['expert_model'],
};
export function guidance(code: string, t: (...s: Text) => string) {
  const group = Object.keys(groups).find((k) => groups[k].includes(code)) ?? 'competition';
  const [why, effect, check] = guides[group].map((x) => t(...x));
  return { why, effect, check };
}
