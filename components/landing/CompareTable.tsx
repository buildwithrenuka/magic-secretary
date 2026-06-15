import { copy } from '@/lib/copy';

const C = copy.landing;

export function CompareTable() {
    return (
        <div className="ms-compare-wrap">
            <table className="ms-compare-table">
                <thead>
                    <tr>
                        <th scope="col">{C.compareColFeature}</th>
                        <th scope="col">{C.compareColTypical}</th>
                        <th scope="col" className="ms-compare-us">
                            {C.compareColUs}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {C.compareRows.map((row) => (
                        <tr key={row.feature}>
                            <th scope="row">{row.feature}</th>
                            <td>{row.typical}</td>
                            <td className="ms-compare-us">{row.us}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
