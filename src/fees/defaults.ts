import type { FeeStructureRow, Grade, SkuItem } from '../types';

/** Default BNR fee structure for academic year (editable in admin). */
export function defaultFeeStructures(academicYear: string): FeeStructureRow[] {
  const rows: Array<{
    grade: Grade;
    newAdmissionFee: number;
    continuingFee: number;
    coCurricularFee: number;
    allowsOtherActivityFee: boolean;
  }> = [
    {
      grade: 'Pre-Nursery',
      newAdmissionFee: 40000,
      continuingFee: 35000,
      coCurricularFee: 0,
      allowsOtherActivityFee: false,
    },
    {
      grade: 'Pre-LKG',
      newAdmissionFee: 44000,
      continuingFee: 35000,
      coCurricularFee: 0,
      allowsOtherActivityFee: false,
    },
    {
      grade: 'Pre-UKG',
      newAdmissionFee: 44000,
      continuingFee: 35000,
      coCurricularFee: 0,
      allowsOtherActivityFee: false,
    },
    {
      grade: 'Grade 1',
      newAdmissionFee: 48000,
      continuingFee: 36000,
      coCurricularFee: 0,
      allowsOtherActivityFee: true,
    },
    {
      grade: 'Grade 2',
      newAdmissionFee: 54000,
      continuingFee: 39000,
      coCurricularFee: 0,
      allowsOtherActivityFee: true,
    },
    {
      grade: 'Grade 3',
      newAdmissionFee: 56000,
      continuingFee: 39000,
      coCurricularFee: 0,
      allowsOtherActivityFee: true,
    },
    {
      grade: 'Grade 4',
      newAdmissionFee: 56000,
      continuingFee: 40000,
      coCurricularFee: 0,
      allowsOtherActivityFee: true,
    },
    {
      grade: 'Grade 5',
      newAdmissionFee: 60000,
      continuingFee: 41000,
      coCurricularFee: 6000,
      allowsOtherActivityFee: true,
    },
    {
      grade: 'Grade 6',
      newAdmissionFee: 60000,
      continuingFee: 42000,
      coCurricularFee: 6000,
      allowsOtherActivityFee: true,
    },
    {
      grade: 'Grade 7',
      newAdmissionFee: 60000,
      continuingFee: 43000,
      coCurricularFee: 6000,
      allowsOtherActivityFee: true,
    },
    {
      grade: 'Grade 8',
      newAdmissionFee: 70000,
      continuingFee: 44000,
      coCurricularFee: 10000,
      allowsOtherActivityFee: true,
    },
    {
      grade: 'Grade 9',
      newAdmissionFee: 80000,
      continuingFee: 45000,
      coCurricularFee: 10000,
      allowsOtherActivityFee: true,
    },
    {
      grade: 'Grade 10',
      newAdmissionFee: 95000,
      continuingFee: 47000,
      coCurricularFee: 20000,
      allowsOtherActivityFee: true,
    },
  ];

  return rows.map((r, i) => ({
    id: `fs_${r.grade.replace(/\s+/g, '_').toLowerCase()}`,
    academicYear,
    grade: r.grade,
    newAdmissionFee: r.newAdmissionFee,
    continuingFee: r.continuingFee,
    coCurricularFee: r.coCurricularFee,
    allowsOtherActivityFee: r.allowsOtherActivityFee,
    sortOrder: i + 1,
  }));
}

export function defaultSkuItems(schoolCode: string): SkuItem[] {
  return [
    {
      id: 'sku_books_pn',
      schoolCode,
      skuCode: `${schoolCode}-BOOK-PN`,
      name: 'Books Set – Pre-Nursery',
      category: 'Books',
      grade: 'Pre-Nursery',
      amount: 2500,
      active: true,
    },
    {
      id: 'sku_uniform_pn',
      schoolCode,
      skuCode: `${schoolCode}-UNI-PN`,
      name: 'Uniform Set – Pre-Nursery',
      category: 'Uniform',
      grade: 'Pre-Nursery',
      amount: 3000,
      active: true,
    },
    {
      id: 'sku_books_g1',
      schoolCode,
      skuCode: `${schoolCode}-BOOK-G1`,
      name: 'Books Set – Grade 1',
      category: 'Books',
      grade: 'Grade 1',
      amount: 4500,
      active: true,
    },
    {
      id: 'sku_uniform_g1',
      schoolCode,
      skuCode: `${schoolCode}-UNI-G1`,
      name: 'Uniform Set – Grade 1',
      category: 'Uniform',
      grade: 'Grade 1',
      amount: 4000,
      active: true,
    },
  ];
}
