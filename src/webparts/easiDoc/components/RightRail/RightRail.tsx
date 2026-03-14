import * as React from 'react';
import { TableOfContents } from './TableOfContents';
import { IHeading } from '../../utils/markdownUtils';

export interface IRightRailProps {
  headings: IHeading[];
}

export const RightRail: React.FunctionComponent<IRightRailProps> = (props) => {
  return <TableOfContents headings={props.headings} />;
};
