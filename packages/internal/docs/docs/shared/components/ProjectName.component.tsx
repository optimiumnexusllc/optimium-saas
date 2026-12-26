import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

const ProjectName = () => {
  const {
    siteConfig: {
      customFields: { projectName = 'Optimium SaaS' },
    },
  } = useDocusaurusContext();

  return projectName;
};

export default ProjectName;
