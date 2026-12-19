import type { RiskReason } from './risk-analysis';
type Text = [string, string, string];
type Copy = (...args: Text) => string;

export const titles: Record<string, Text> = {
  co_bid: ['Doimiy raqiblar', 'Repeated co-bidders', 'Постоянные соперники'],
  cover_bid: ['Bitta g‘olib, takroriy raqib', 'Recurring losing bidder', 'Постоянный проигравший'],
  close_bids: ['Takliflar juda yaqin', 'Nearly equal bids', 'Близкие предложения'],
  timing: ['Bir vaqtda taklif berish', 'Nearly simultaneous bids', 'Одновременные заявки'],
  related_bid: ['Ishtirokchilar o‘rtasidagi aloqa', 'Linked bidders', 'Связанные участники'],
  related_party: ['Buyurtmachi bilan bog‘liqlik', 'Link with buyer', 'Связь с заказчиком'],
  market: ['Bozor narxidan yuqori', 'Above market quote', 'Выше рыночной цены'],
  amended: ['Qo‘shimcha kelishuv bilan oshgan summa', 'Increase by amendment', 'Увеличение по допсоглашению'],
  payment_gap: ['To‘lov ijrodan ortiq', 'Payment exceeds acceptance', 'Оплата выше приёмки'],
  unreceived: ['Qabul qaydisiz to‘lov', 'Payment without acceptance', 'Оплата без приёмки'],
  young_supplier: [
    'Yangi kompaniyaning takroriy g‘alabasi',
    'New company winning repeatedly',
    'Новая компания часто выигрывает',
  ],
  burst: ['Bir soatda bir xil lotlar', 'Identical lots within an hour', 'Одинаковые лоты за час'],
  split_day: ['Bir kunda takroriy xarid', 'Repeated purchase in one day', 'Повторы за день'],
  split_month: ['Bir oyda takroriy xarid', 'Repeated monthly purchases', 'Повторы за месяц'],
  multi_vendor: [
    'Bir mahsulot, bir nechta sotuvchi',
    'Multiple suppliers for one item',
    'Несколько поставщиков товара',
  ],
  cross_market: ['Ikki platformada bir xil xarid', 'Cross-platform purchases', 'Закупки на двух площадках'],
  near_limit: ['Limitga yaqin xaridlar', 'Near the configured limit', 'Суммы около заданного лимита'],
  year_end: [
    'Dekabrdagi xarajatlar ulushi',
    'December spending concentration',
    'Концентрация расходов в декабре',
  ],
  reaward: ['Bekordan keyin qimmatroq xarid', 'Costlier replacement', 'Удорожание после отмены'],
  price_gap: [
    'Boshqa xaridorlarga nisbatan qimmat',
    'Above comparable buyers',
    'Дороже, чем у других заказчиков',
  ],
  bulk: ['Ko‘proq miqdor, qimmatroq birlik', 'Bulk price premium', 'Больший объём по высокой цене'],
  price_spike: ['Birlik narxi keskin oshgan', 'Unit price spike', 'Скачок цены за единицу'],
  artificial_discount: [
    'Chegirmadan keyin ham qimmat',
    'Still expensive after discount',
    'Дорого даже после скидки',
  ],
  model_price: ['Narx model taxminidan yuqori', 'Above price estimate', 'Выше прогноза цены'],
  low_cancel: ['Arzon bitim bekor qilingan', 'Low-price cancellation', 'Отмена дешёвого договора'],
  cancel_rate: ['Sotuvchida ko‘p bekor qilish', 'Supplier cancellations', 'Отмены у поставщика'],
  buyer_cancel: ['Buyurtmachida ko‘p bekor qilish', 'Buyer cancellations', 'Отмены у заказчика'],
  pair_cancel: ['Tomonlar orasida ko‘p bekor qilish', 'Repeated pair cancellations', 'Частые отмены у пары'],
  advance_cancel: [
    'Avans shartli bitim bekor qilingan',
    'Advance clause and cancellation',
    'Отмена договора с авансом',
  ],
  execution_gap: [
    'Ijro to‘liq ko‘rinmayapti',
    'Possible partial performance',
    'Возможное неполное исполнение',
  ],
  many_no_cut: [
    'Ko‘p ishtirokchi, kam pasayish',
    'Many bidders, little saving',
    'Много участников, малая скидка',
  ],
  short_window: ['Qisqa taklif muddati', 'Short bidding window', 'Короткий срок подачи'],
  value_share: ['Mablag‘ bir sotuvchida jamlangan', 'Spending concentration', 'Концентрация расходов'],
  dependent: ['Sotuvchi bitta mijozga bog‘liq', 'Supplier dependency', 'Зависимость от заказчика'],
  mutual: ['Ikki tomonlama bog‘liqlik', 'Mutual dependency', 'Взаимная зависимость'],
  new_large: [
    'Birinchi ko‘ringan yirik bitim',
    'Large first observed award',
    'Крупный первый договор в архиве',
  ],
  reciprocal: ['O‘zaro xaridlar', 'Reciprocal purchases', 'Взаимные закупки'],
  cycle: ['Yopiq xaridlar zanjiri', 'Closed procurement loop', 'Замкнутая цепочка'],
  rotation: ['G‘oliblar navbat bilan almashgan', 'Alternating winners', 'Чередование победителей'],
  new_winner: [
    'Yangi sotuvchi bilan narx pasaygan',
    'Price drop with new supplier',
    'Снижение цены с новым поставщиком',
  ],
  regional: ['Bitta hududdagi savdolar', 'Regional concentration', 'Концентрация по региону'],
  ai_day: ['AI · Noodatiy xarid kuni', 'AI · Unusual purchasing day', 'ИИ · Необычный день закупок'],
  expert_model: [
    'AI · Ekspert baholariga o‘xshash',
    'AI · Similar to reviewed cases',
    'ИИ · Сходство с проверенными случаями',
  ],
};

const number = (value: unknown) => Number(value).toLocaleString('ru-RU', { maximumFractionDigits: 2 });
export function observation(reason: RiskReason, t: Copy) {
  const f = reason.facts;
  const sum = number(f.total);
  const series = t(
    `${f.lots} ta lot, jami ${sum} so‘m`,
    `${f.lots} lots totaling UZS ${sum}`,
    `${f.lots} лот., всего ${sum} сум`,
  );
  switch (reason.code) {
    case 'co_bid':
      return t(
        'Ikki kompaniya shu buyurtmachining 5 ta lotida birga qatnashgan.',
        'Two companies entered five lots together for this buyer.',
        'Две компании участвовали вместе в пяти лотах заказчика.',
      );
    case 'cover_bid':
      return t(
        'Bir raqib 5 marta ayni sotuvchiga yutqazgan.',
        'One bidder lost to the same supplier five times.',
        'Один участник пять раз проиграл одному поставщику.',
      );
    case 'close_bids':
      return (
        t('Takliflar farqi 0,1% dan oshmagan.', 'Bids differed by at most 0.1%.', 'Разница заявок до 0,1%.') +
        ' ' +
        number(f.first) +
        ' / ' +
        number(f.second) +
        ' UZS'
      );
    case 'timing':
      return t(
        `Takliflar oralig‘i ${f.seconds} soniya.`,
        `Submissions were ${f.seconds} s apart.`,
        `Интервал подачи ${f.seconds} с.`,
      );
    case 'related_bid':
      return (
        t(
          'Kamida ikki ishtirokchining umumiy belgisi',
          'Shared bidder attribute',
          'Общий признак заявителей',
        ) +
        ' · ' +
        {
          owners: t('Ta’sischi', 'Founder', 'Учредитель'),
          beneficiaries: t('Benefitsiar', 'Beneficiary', 'Бенефициар'),
          directors: t('Direktor', 'Director', 'Директор'),
          contacts: t('Kontakt', 'Contact', 'Контакт'),
        }[String(f.link)]
      );
    case 'related_party':
      return t(
        'Buyurtmachi va ishtirokchida umumiy ta’sischi yoki benefitsiar qayd etilgan.',
        'Buyer and bidder have a shared founder or beneficiary.',
        'Общий учредитель или бенефициар у заказчика и участника.',
      );
    case 'young_supplier':
      return t(
        'Ro‘yxatdan o‘tganidan keyingi 90 kunda uchta bitim.',
        'Three awards within 90 days of registration.',
        'Три договора за 90 дней после регистрации.',
      );
    case 'payment_gap':
    case 'unreceived':
      return (
        t(
          'Qabul qilingan summa va yakuniy to‘lov',
          'Accepted and settled amounts',
          'Приёмка и итоговый платёж',
        ) +
        ' · ' +
        number(f.received) +
        ' / ' +
        number(f.paid) +
        ' UZS'
      );
    case 'amended':
      return (
        t('Dastlabki va o‘zgargan summa', 'Original and amended value', 'Исходная и изменённая сумма') +
        ' · ' +
        number(f.old) +
        ' → ' +
        number(f.price) +
        ' UZS'
      );
    case 'market':
      return (
        t(
          'Mos shartdagi bozor narxi va xarid narxi',
          'Matched quote and purchase price',
          'Сопоставимая рыночная цена и цена закупки',
        ) +
        ' · ' +
        number(f.old) +
        ' → ' +
        number(f.price) +
        ' UZS'
      );
    case 'burst':
    case 'split_day': {
      const seconds = Number(f.seconds);
      const time = `${Math.floor(seconds / 60)} ${t('daq', 'min', 'мин')} ${seconds % 60} ${t('soniya', 's', 'сек')}`;
      return t(
        `${time} ichida ${series}. Tomonlar, mahsulot, miqdor va narx bir xil. ${f.one} tasida bitta ishtirokchi.`,
        `${series} in ${time} with identical parties, item, quantity and price. Single bidder in ${f.one}.`,
        `${series} за ${time}. Те же стороны, товар, количество и цена. С одним участником — ${f.one}.`,
      );
    }
    case 'multi_vendor':
    case 'split_month':
      return t(
        `${series}. Bir oyda ${f.days} kun, ${f.vendors} ta sotuvchi.`,
        `${series} across ${f.days} days and ${f.vendors} suppliers in one month.`,
        `${series} за месяц. Дней — ${f.days}, поставщиков — ${f.vendors}.`,
      );
    case 'cross_market':
      return (
        series +
        t(
          '. Shu oyda do‘kon va milliy do‘konda bir xil mahsulot olingan.',
          '. Same item in both shops this month.',
          '. Один товар в двух магазинах за месяц.',
        )
      );
    case 'near_limit':
      return (
        series +
        t(
          `. Har biri ${number(f.limit)} so‘mlik chegaradan 5% gacha past.`,
          `. Each within 5% below UZS ${number(f.limit)}.`,
          `. Каждый до 5% ниже ${number(f.limit)} сум.`,
        )
      );
    case 'year_end':
      return t(
        `Dekabrda ${f.lots} lotga yil xarajatining ${f.share}% i ketgan.`,
        `December accounts for ${f.share}% of observed annual spending across ${f.lots} lots.`,
        `Декабрь — ${f.share}% расходов за год, ${f.lots} лот.`,
      );
    case 'buyer_cancel':
    case 'cancel_rate':
    case 'pair_cancel':
      return t(
        `${f.lots} ta bitimdan ${f.canceled} tasi bekor qilingan.`,
        `${f.canceled} of ${f.lots} deals were cancelled.`,
        `Отменено ${f.canceled} из ${f.lots} договоров.`,
      );
    case 'advance_cancel':
      return t(
        `Bekor qilingan shartnomada ${f.percent}% avans ko‘zda tutilgan. To‘lov tasdiqlanmagan.`,
        `A ${f.percent}% advance was planned. Payment is unverified.`,
        `Предусмотрен аванс ${f.percent}%. Оплата не подтверждена.`,
      );
    case 'execution_gap':
      return t(
        `Yakunlangan bitimda ijro ${f.percent}% ko‘rsatilgan.`,
        `Completion reported at ${f.percent}% despite closed status.`,
        `Закрытый договор, исполнение ${f.percent}%.`,
      );
    case 'many_no_cut':
      return t(
        `${f.bids} ishtirokchi bo‘lsa ham narx ${f.discount}% pasaygan.`,
        `${f.bids} participants, price fell by ${f.discount}%.`,
        `${f.bids} участников, снижение цены на ${f.discount}%.`,
      );
    case 'short_window':
      return t(
        `Taklif berish uchun ${f.hours} soat ajratilgan.`,
        `Bidding was open for ${f.hours} hours.`,
        `Подача заявок длилась ${f.hours} ч.`,
      );
    case 'value_share':
    case 'mutual':
    case 'dependent':
      return t(
        `${series}. Buyurtmachi xarajatining ${f.share}% i shu sotuvchiga ketgan. Sotuvchining arxivdagi savdosining ${f.dependence}% i shu mijozga to‘g‘ri keladi.`,
        `${series}. ${f.share}% of buyer spending and ${f.dependence}% of supplier sales observed here.`,
        `${series}. ${f.share}% расходов заказчика и ${f.dependence}% продаж поставщика в выборке.`,
      );
    case 'new_large':
      return t(
        `Sotuvchining arxivdagi ilk bitimi eng yirik 1% qatorida. Chegara ${number(f.limit)} so‘m.`,
        `First observed award is in the top 1%, above UZS ${number(f.limit)}.`,
        `Первый договор в выборке входит в 1% крупнейших, выше ${number(f.limit)} сум.`,
      );
    case 'cycle':
    case 'reciprocal':
      return (
        t('Xarid yo‘nalishi STIR bo‘yicha', 'Procurement links by tax ID', 'Связи закупок по ИНН') +
        ' · ' +
        (f.path as string[]).join(' → ')
      );
    case 'rotation':
      return t(
        `${f.days} kun ichida 6 ta xaridni ikki sotuvchi navbat bilan yutgan.`,
        `Two sellers alternated for six awards over ${f.days} days.`,
        `Два поставщика по очереди выиграли 6 закупок за ${f.days} дн.`,
      );
    case 'regional':
      return t(
        `${f.lots} ta bitimdan ${f.local} tasi bitta hududda, kamida 5 xaridor.`,
        `${f.local} of ${f.lots} deals in one region, at least 5 buyers overall.`,
        `${f.local} из ${f.lots} договоров в одном регионе, всего от 5 покупателей.`,
      );
    case 'ai_day':
      return t(
        `${series}. ${f.vendors} ta sotuvchi, ${f.one} ta lotda yagona ishtirokchi. Oldingi ${f.training} xarid kunining medianasi ${number(f.typical)} so‘m. Ikki model ham bu kunni noodatiy deb ajratdi.`,
        `${series}, ${f.vendors} suppliers, ${f.one} single-bid lots. Median across ${f.training} prior buyer-days was UZS ${number(f.typical)}. Both models flagged this day.`,
        `${series}, поставщиков — ${f.vendors}, один участник в ${f.one} лотах. Медиана за ${f.training} предыдущих дней заказчиков — ${number(f.typical)} сум. Обе модели выделили день.`,
      );
    case 'expert_model': {
      const labels: Record<string, Text> = {
        value: ['Summa', 'Value', 'Сумма'],
        bids: ['Ishtirokchilar', 'Bids', 'Участники'],
        advance: ['Avans', 'Advance', 'Аванс'],
        hours: ['Muddat', 'Window', 'Срок'],
        discount: ['Chegirma', 'Discount', 'Скидка'],
        canceled: ['Bekor qilish', 'Cancellation', 'Отмена'],
        quantity: ['Miqdor', 'Quantity', 'Количество'],
        unit_price: ['Narx', 'Price', 'Цена'],
      };
      return (
        t(
          'CatBoost va XGBoost ajratdi. XGBoost SHAP omillari',
          'Both models flagged it. XGBoost SHAP contributions',
          'Обе модели выделили лот. Вклад SHAP для XGBoost',
        ) +
        ' · ' +
        (f.factors as { key: string; impact: number }[])
          .map((x) => t(...labels[x.key]) + ' +' + x.impact)
          .join(', ')
      );
    }
    default: {
      if (!f.old) return '';
      const diff = Math.round(100 * (Number(f.price) / Number(f.old) - 1));
      const label =
        reason.code === 'reaward' || reason.code === 'price_spike'
          ? t('Oldingi narx', 'Earlier price', 'Прежняя цена')
          : reason.code === 'model_price'
            ? t('XGBoost taxmini', 'XGBoost estimate', 'Прогноз XGBoost')
            : t('Xaridorlar medianasi', 'Median across buyers', 'Медиана по покупателям');
      const context =
        reason.code === 'reaward'
          ? t(
              `Bitimlar oralig‘i ${number(f.hours)} soat. Sotuvchi ${f.changed ? 'almashgan' : 'o‘zgarmagan'}.`,
              `Deals ${f.hours} hours apart. ${f.changed ? 'Different' : 'Same'} supplier.`,
              `Интервал ${number(f.hours)} ч. ${f.changed ? 'Другой' : 'Тот же'} поставщик.`,
            )
          : f.buyers
            ? t(
                `${f.buyers} xaridor, ${f.lots} lot. ${f.same ? 'Sotuvchi bir xil.' : ''} ${!f.unit ? 'O‘lchov birligini tekshiring.' : ''}`,
                `${f.buyers} buyers, ${f.lots} lots. ${f.same ? 'Same seller.' : ''} ${!f.unit ? 'Verify unit.' : ''}`,
                `${f.buyers} заказч., ${f.lots} лот. ${f.same ? 'Тот же продавец.' : ''} ${!f.unit ? 'Сверьте единицу.' : ''}`,
              )
            : '';
      return `${label} ${number(f.old)} → ${number(f.price)} UZS (${diff > 0 ? '+' : ''}${diff}%). ${context}`;
    }
  }
}
